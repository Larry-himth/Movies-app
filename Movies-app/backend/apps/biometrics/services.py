"""WebAuthn registration/authentication ceremonies.

Uses py_webauthn, which is wire-compatible with the @simplewebauthn/browser
frontend library: options_to_json() produces exactly what
startRegistration()/startAuthentication() expect, and the credential objects
those functions return can be passed straight into verify_*_response().
"""

from django.conf import settings
from django.utils import timezone
from webauthn import (
    generate_authentication_options,
    generate_registration_options,
    options_to_json,
    verify_authentication_response,
    verify_registration_response,
)
from webauthn.helpers import base64url_to_bytes, bytes_to_base64url
from webauthn.helpers.structs import (
    AuthenticatorSelectionCriteria,
    PublicKeyCredentialDescriptor,
    UserVerificationRequirement,
)

from apps.notifications.services import create_notification

from .models import WebAuthnCredential


def build_registration_options_json(user) -> str:
    exclude = [
        PublicKeyCredentialDescriptor(id=base64url_to_bytes(cred.credential_id))
        for cred in user.webauthn_credentials.all()
    ]
    options = generate_registration_options(
        rp_id=settings.WEBAUTHN_RP_ID,
        rp_name=settings.WEBAUTHN_RP_NAME,
        user_id=str(user.id).encode(),
        user_name=user.email,
        user_display_name=user.display_name or user.email,
        exclude_credentials=exclude,
        authenticator_selection=AuthenticatorSelectionCriteria(
            user_verification=UserVerificationRequirement.REQUIRED,
        ),
    )
    return options_to_json(options), bytes_to_base64url(options.challenge)


def verify_registration(*, user, credential: dict, expected_challenge_b64: str, device_name: str = ""):
    verification = verify_registration_response(
        credential=credential,
        expected_challenge=base64url_to_bytes(expected_challenge_b64),
        expected_rp_id=settings.WEBAUTHN_RP_ID,
        expected_origin=settings.WEBAUTHN_ORIGIN,
        require_user_verification=True,
    )
    created = WebAuthnCredential.objects.create(
        user=user,
        credential_id=bytes_to_base64url(verification.credential_id),
        public_key=verification.credential_public_key,
        sign_count=verification.sign_count,
        device_name=device_name,
    )
    create_notification(
        user_id=user.id,
        type="biometric_credential_added",
        title="New biometric login added",
        body=f"Biometric login was enabled for your account on: {device_name or 'a device'}.",
    )
    return created


def build_authentication_options_json(user) -> tuple[str, str]:
    allow_credentials = [
        PublicKeyCredentialDescriptor(id=base64url_to_bytes(cred.credential_id))
        for cred in user.webauthn_credentials.all()
    ]
    options = generate_authentication_options(
        rp_id=settings.WEBAUTHN_RP_ID,
        allow_credentials=allow_credentials,
        user_verification=UserVerificationRequirement.REQUIRED,
    )
    return options_to_json(options), bytes_to_base64url(options.challenge)


def verify_authentication(*, credential: dict, expected_challenge_b64: str) -> WebAuthnCredential:
    raw_credential_id = base64url_to_bytes(credential["rawId"] if isinstance(credential, dict) else credential.raw_id)
    stored = WebAuthnCredential.objects.select_related("user").get(
        credential_id=bytes_to_base64url(raw_credential_id)
    )

    verification = verify_authentication_response(
        credential=credential,
        expected_challenge=base64url_to_bytes(expected_challenge_b64),
        expected_rp_id=settings.WEBAUTHN_RP_ID,
        expected_origin=settings.WEBAUTHN_ORIGIN,
        credential_public_key=bytes(stored.public_key),
        credential_current_sign_count=stored.sign_count,
        require_user_verification=True,
    )

    stored.sign_count = verification.new_sign_count
    stored.last_used_at = timezone.now()
    stored.save(update_fields=["sign_count", "last_used_at"])
    return stored
