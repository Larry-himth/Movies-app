from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.movies.models import Movie

from .models import Review
from .serializers import ReviewCreateSerializer, ReviewOutSerializer, ReviewUpdateSerializer
from .services import (
    DuplicateReviewError,
    create_review,
    delete_review,
    hydrate_review,
    reviews_with_comments,
    update_review,
)


class MovieReviewsView(APIView):
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get(self, request, movie_id):
        movie = get_object_or_404(Movie, pk=movie_id)
        sort = request.query_params.get("sort", "best")
        limit_param = request.query_params.get("limit")
        limit = int(limit_param) if limit_param else None
        reviews = reviews_with_comments(movie, sort=sort, limit=limit)
        return Response(ReviewOutSerializer(reviews, many=True).data)

    def post(self, request, movie_id):
        movie = get_object_or_404(Movie, pk=movie_id)
        serializer = ReviewCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            review = create_review(
                movie=movie,
                user=request.user,
                stars=serializer.validated_data["stars"],
                comment_body=serializer.validated_data["comment"],
            )
        except DuplicateReviewError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(ReviewOutSerializer(hydrate_review(review)).data, status=status.HTTP_201_CREATED)


class ReviewDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        review = get_object_or_404(Review, pk=pk, user=request.user)
        serializer = ReviewUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        update_review(
            review=review,
            stars=serializer.validated_data.get("stars"),
            comment_body=serializer.validated_data.get("comment"),
        )
        return Response(ReviewOutSerializer(hydrate_review(review)).data)

    def delete(self, request, pk):
        review = get_object_or_404(Review, pk=pk, user=request.user)
        delete_review(review)
        return Response(status=status.HTTP_204_NO_CONTENT)
