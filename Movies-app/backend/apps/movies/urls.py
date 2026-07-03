from django.urls import path

from apps.downloads.views import MovieDownloadListView
from apps.reviews.views import MovieReviewsView

from .views import LatestMoviesView, MovieDetailView, MovieSearchView

urlpatterns = [
    path("search/", MovieSearchView.as_view(), name="movie-search"),
    path("latest/", LatestMoviesView.as_view(), name="movie-latest"),
    path("<int:pk>/", MovieDetailView.as_view(), name="movie-detail"),
    path("<int:movie_id>/reviews/", MovieReviewsView.as_view(), name="movie-reviews"),
    path("<int:movie_id>/downloads/", MovieDownloadListView.as_view(), name="movie-downloads"),
]
