from django.urls import path

from .views import ReviewDetailView

# Mounted at /api/reviews/ - the movie-scoped list/create lives at
# /api/movies/<id>/reviews/, wired directly in apps.movies.urls to avoid a
# circular app dependency (movies doesn't need to import reviews).
urlpatterns = [
    path("<int:pk>/", ReviewDetailView.as_view(), name="review-detail"),
]
