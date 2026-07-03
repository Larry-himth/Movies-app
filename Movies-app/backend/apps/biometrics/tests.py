"""WebAuthn tests.

Generating a genuinely valid signed attestation/assertion requires a real
(or software) FIDO2 authenticator, which is impractical to depend on in CI
(see the plan's own note on this). Instead we mock py_webauthn's verify_*
functions - trusting that already-published library to correctly validate
cryptographic signatures - and thoroughly test the surrounding logic that is
actually ours: challenge storage in the session, credential persistence,
sign_count/last_used_at bookkeeping, JWT issuance on successful biometric
login, and all the HTTP-level error paths.
"""

from types import SimpleNamespace

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from webauthn.helpers import bytes_to_base64url
from webauthn.helpers.exceptions import InvalidAuthenticationResponse, InvalidRegistrationResponse

from .models import WebAuthnCredential

User = get_user_model()


@pytest.fixture
def user(db):
    return User.objects.create_user(email="bio@example.com", password="pw123456!")


@pytest.fixture
def auth_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


# --- registration options ---


@pytest.mark.django_db
def test_registration_options_requires_auth():
    client = APIClient()
    response = client.post("/api/auth/webauthn/register/options/")
    assert response.status_code == 401


@pytest.mark.django_db
def test_registration_options_returns_valid_options_and_stores_challenge(auth_client, user):
    response = auth_client.post("/api/auth/webauthn/register/options/")

    assert response.status_code == 200
    data = response.json()
    assert data["rp"]["id"] == "localhost"
    assert data["user"]["name"] == user.email
    assert "challenge" in data
    assert auth_client.session.get("webauthn_reg_challenge") is not None


@pytest.mark.django_db
def test_registration_options_excludes_existing_credentials(auth_client, user):
    existing = WebAuthnCredential.objects.create(
        user=user,
        credential_id=bytes_to_base64url(b"existing-cred-id"),
        public_key=b"fake-public-key",
        sign_count=0,
    )

    response = auth_client.post("/api/auth/webauthn/register/options/")

    excluded_ids = [c["id"] for c in response.json()["excludeCredentials"]]
    assert existing.credential_id in excluded_ids


# --- registration verify ---


@pytest.mark.django_db
def test_registration_verify_without_pending_challenge_fails(auth_client):
    response = auth_client.post(
        "/api/auth/webauthn/register/verify/", {"credential": {}}, format="json"
    )
    assert response.status_code == 400


@pytest.mark.django_db
def test_registration_verify_success_creates_credential(auth_client, user, monkeypatch):
    auth_client.post("/api/auth/webauthn/register/options/")  # seeds session challenge

    fake_verification = SimpleNamespace(
        credential_id=b"new-credential-id",
        credential_public_key=b"new-public-key-bytes",
        sign_count=0,
    )
    monkeypatch.setattr(
        "apps.biometrics.services.verify_registration_response",
        lambda **kwargs: fake_verification,
    )

    response = auth_client.post(
        "/api/auth/webauthn/register/verify/",
        {"credential": {"id": "whatever"}, "device_name": "Test Phone"},
        format="json",
    )

    assert response.status_code == 201
    credential = WebAuthnCredential.objects.get(user=user)
    assert credential.credential_id == bytes_to_base64url(b"new-credential-id")
    assert credential.device_name == "Test Phone"


@pytest.mark.django_db
def test_registration_verify_invalid_response_returns_400(auth_client, monkeypatch):
    auth_client.post("/api/auth/webauthn/register/options/")

    def raise_invalid(**kwargs):
        raise InvalidRegistrationResponse("bad signature")

    monkeypatch.setattr(
        "apps.biometrics.services.verify_registration_response", raise_invalid
    )

    response = auth_client.post(
        "/api/auth/webauthn/register/verify/", {"credential": {}}, format="json"
    )
    assert response.status_code == 400
    assert WebAuthnCredential.objects.count() == 0


# --- login options ---


@pytest.mark.django_db
def test_login_options_unknown_email_returns_400():
    client = APIClient()
    response = client.post("/api/auth/webauthn/login/options/", {"email": "nobody@example.com"})
    assert response.status_code == 400


@pytest.mark.django_db
def test_login_options_user_without_credentials_returns_400(user):
    client = APIClient()
    response = client.post("/api/auth/webauthn/login/options/", {"email": user.email})
    assert response.status_code == 400


@pytest.mark.django_db
def test_login_options_returns_allow_credentials_for_user(user):
    cred = WebAuthnCredential.objects.create(
        user=user,
        credential_id=bytes_to_base64url(b"cred-1"),
        public_key=b"pubkey",
        sign_count=0,
    )
    client = APIClient()

    response = client.post("/api/auth/webauthn/login/options/", {"email": user.email})

    assert response.status_code == 200
    data = response.json()
    allow_ids = [c["id"] for c in data["allowCredentials"]]
    assert cred.credential_id in allow_ids
    assert client.session.get("webauthn_auth_challenge") is not None


# --- login verify ---


@pytest.mark.django_db
def test_login_verify_without_pending_challenge_fails():
    client = APIClient()
    response = client.post(
        "/api/auth/webauthn/login/verify/", {"credential": {}}, format="json"
    )
    assert response.status_code == 400


@pytest.mark.django_db
def test_login_verify_unknown_credential_returns_401(user):
    client = APIClient()
    WebAuthnCredential.objects.create(
        user=user, credential_id=bytes_to_base64url(b"known"), public_key=b"pk", sign_count=0
    )
    client.post("/api/auth/webauthn/login/options/", {"email": user.email})

    response = client.post(
        "/api/auth/webauthn/login/verify/",
        {"credential": {"rawId": bytes_to_base64url(b"unknown-cred")}},
        format="json",
    )
    assert response.status_code == 401


@pytest.mark.django_db
def test_login_verify_success_issues_jwt_and_updates_sign_count(user, monkeypatch):
    cred = WebAuthnCredential.objects.create(
        user=user, credential_id=bytes_to_base64url(b"known"), public_key=b"pk", sign_count=5
    )
    client = APIClient()
    client.post("/api/auth/webauthn/login/options/", {"email": user.email})

    fake_verification = SimpleNamespace(new_sign_count=6)
    monkeypatch.setattr(
        "apps.biometrics.services.verify_authentication_response",
        lambda **kwargs: fake_verification,
    )

    response = client.post(
        "/api/auth/webauthn/login/verify/",
        {"credential": {"rawId": cred.credential_id}},
        format="json",
    )

    assert response.status_code == 200
    assert "access" in response.data
    assert response.data["user"]["email"] == user.email
    assert response.cookies["refresh_token"].value

    cred.refresh_from_db()
    assert cred.sign_count == 6
    assert cred.last_used_at is not None


@pytest.mark.django_db
def test_login_verify_invalid_response_returns_401(user, monkeypatch):
    cred = WebAuthnCredential.objects.create(
        user=user, credential_id=bytes_to_base64url(b"known"), public_key=b"pk", sign_count=5
    )
    client = APIClient()
    client.post("/api/auth/webauthn/login/options/", {"email": user.email})

    def raise_invalid(**kwargs):
        raise InvalidAuthenticationResponse("bad signature")

    monkeypatch.setattr(
        "apps.biometrics.services.verify_authentication_response", raise_invalid
    )

    response = client.post(
        "/api/auth/webauthn/login/verify/",
        {"credential": {"rawId": cred.credential_id}},
        format="json",
    )
    assert response.status_code == 401
