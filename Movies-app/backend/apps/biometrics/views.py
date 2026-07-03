from django.contrib.auth import get_user_model
from django.http import HttpResponse
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from webauthn.helpers.exceptions import InvalidAuthenticationResponse, InvalidRegistrationResponse

from apps.users.cookies import issue_tokens_for_user, set_refresh_cookie
from apps.users.serializers import UserSerializer

from .models import WebAuthnCredential
from .services import (
    build_authentication_options_json,
    build_registration_options_json,
    verify_authentication,
    verify_registration,
)

User = get_user_model()

REG_CHALLENGE_SESSION_KEY = "webauthn_reg_challenge"
AUTH_CHALLENGE_SESSION_KEY = "webauthn_auth_challenge"


class RegisterOptionsView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        options_json, challenge_b64 = build_registration_options_json(request.user)
        request.session[REG_CHALLENGE_SESSION_KEY] = challenge_b64
        return HttpResponse(options_json, content_type="application/json")


class RegisterVerifyView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        challenge_b64 = request.session.get(REG_CHALLENGE_SESSION_KEY)
        if not challenge_b64:
            return Response(
                {"detail": "No pending registration. Please try again."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            verify_registration(
                user=request.user,
                credential=request.data.get("credential"),
                expected_challenge_b64=challenge_b64,
                device_name=request.data.get("device_name", ""),
            )
        except InvalidRegistrationResponse as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        finally:
            request.session.pop(REG_CHALLENGE_SESSION_KEY, None)

        return Response(status=status.HTTP_201_CREATED)


class LoginOptionsView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email", "")
        user = User.objects.filter(email__iexact=email).first()

        if not user or not user.webauthn_credentials.exists():
            return Response(
                {"detail": "Biometric login is not available for this account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        options_json, challenge_b64 = build_authentication_options_json(user)
        request.session[AUTH_CHALLENGE_SESSION_KEY] = challenge_b64
        return HttpResponse(options_json, content_type="application/json")


class LoginVerifyView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        challenge_b64 = request.session.get(AUTH_CHALLENGE_SESSION_KEY)
        if not challenge_b64:
            return Response(
                {"detail": "No pending biometric login. Please try again."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            credential = verify_authentication(
                credential=request.data.get("credential"),
                expected_challenge_b64=challenge_b64,
            )
        except (InvalidAuthenticationResponse, WebAuthnCredential.DoesNotExist):
            return Response(
                {"detail": "Biometric verification failed."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        finally:
            request.session.pop(AUTH_CHALLENGE_SESSION_KEY, None)

        user = credential.user
        access, refresh = issue_tokens_for_user(user)
        response = Response({"access": access, "user": UserSerializer(user).data})
        set_refresh_cookie(response, str(refresh))
        return response
