from django.urls import path

from . import views

urlpatterns = [
    path("signup", views.signup, name="signup"),
    path("signin", views.signin, name="signin"),
    path("brute-force-toggle", views.brute_force_toggle, name="brute_force_toggle"),
    path("xss-toggle", views.xss_toggle, name="xss_toggle"),
    path("search", views.search_page, name="search_page"),
    path("profile", views.profile_get, name="profile_get"),
    path("profile/update", views.profile_update, name="profile_update"),
    path("password-reset/request", views.password_reset_request, name="password_reset_request"),
    path("password-reset/verify-otp", views.password_reset_verify_otp, name="password_reset_verify_otp"),
    path("password-reset/confirm", views.password_reset_confirm, name="password_reset_confirm"),
]
