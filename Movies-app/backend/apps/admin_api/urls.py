from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import AdminMovieViewSet, AdminReviewListView, AdminReviewModerateView, AdminUserViewSet

router = DefaultRouter()
router.register("movies", AdminMovieViewSet, basename="admin-movie")
router.register("users", AdminUserViewSet, basename="admin-user")

urlpatterns = [
    path("", include(router.urls)),
    path("reviews/", AdminReviewListView.as_view(), name="admin-review-list"),
    path("reviews/<int:pk>/", AdminReviewModerateView.as_view(), name="admin-review-moderate"),
]
