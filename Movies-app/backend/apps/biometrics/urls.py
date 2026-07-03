from django.urls import path

from .views import LoginOptionsView, LoginVerifyView, RegisterOptionsView, RegisterVerifyView

urlpatterns = [
    path("register/options/", RegisterOptionsView.as_view(), name="webauthn-register-options"),
    path("register/verify/", RegisterVerifyView.as_view(), name="webauthn-register-verify"),
    path("login/options/", LoginOptionsView.as_view(), name="webauthn-login-options"),
    path("login/verify/", LoginVerifyView.as_view(), name="webauthn-login-verify"),
]
