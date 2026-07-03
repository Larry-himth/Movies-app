from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Movie
from .serializers import MovieSerializer
from .services import search_movies


class MovieSearchView(APIView):
    def get(self, request):
        query = request.query_params.get("q", "").strip()
        if not query:
            return Response(
                {"detail": "Query parameter 'q' is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        year_param = request.query_params.get("year")
        year = None
        if year_param:
            try:
                year = int(year_param)
            except ValueError:
                return Response(
                    {"detail": "Query parameter 'year' must be an integer."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        movies = search_movies(query, year)
        return Response(MovieSerializer(movies, many=True).data)


class MovieDetailView(generics.RetrieveAPIView):
    queryset = Movie.objects.all()
    serializer_class = MovieSerializer


class LatestMoviesView(generics.ListAPIView):
    """Recently added movies, shown on the homepage."""

    queryset = Movie.objects.order_by("-created_at")[:8]
    serializer_class = MovieSerializer
    pagination_class = None
