from django.conf import settings
from django.db import models


class WebAuthnCredential(models.Model):
    """A registered platform authenticator (Face ID / Touch ID / fingerprint)
    tied to a user, used for passwordless biometric login on return visits."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, related_name="webauthn_credentials", on_delete=models.CASCADE
    )
    credential_id = models.CharField(max_length=255, unique=True)  # base64url-encoded
    public_key = models.BinaryField()  # raw COSE public key bytes
    sign_count = models.PositiveIntegerField(default=0)
    device_name = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_used_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.device_name or f"Credential for {self.user_id}"
