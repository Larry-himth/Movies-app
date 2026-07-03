from django.conf import settings
from rest_framework_simplejwt.tokens import RefreshToken


def issue_tokens_for_user(user):
    """Returns (access_token_str, refresh_token_obj)."""
    refresh = RefreshToken.for_user(user)
    return str(refresh.access_token), refresh


def set_refresh_cookie(response, refresh_token_str):
    response.set_cookie(
        key=settings.JWT_REFRESH_COOKIE_NAME,
        value=refresh_token_str,
        httponly=True,
        secure=not settings.DEBUG,
        samesite="Lax",
        path=settings.JWT_REFRESH_COOKIE_PATH,
        max_age=int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds()),
    )


def clear_refresh_cookie(response):
    response.delete_cookie(
        key=settings.JWT_REFRESH_COOKIE_NAME,
        path=settings.JWT_REFRESH_COOKIE_PATH,
    )
