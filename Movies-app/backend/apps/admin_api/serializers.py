from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.movies.models import Movie

User = get_user_model()


class AdminMovieSerializer(serializers.ModelSerializer):
    class Meta:
        model = Movie
        fields = [
            "id",
            "tmdb_id",
            "title",
            "release_year",
            "description",
            "trailer_key",
            "poster_url",
            "average_rating",
            "rating_count",
            "is_admin_override",
        ]
        read_only_fields = ["id", "average_rating", "rating_count", "is_admin_override"]


class AdminUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "display_name", "is_staff", "is_active", "date_joined"]
        read_only_fields = ["id", "email", "display_name", "date_joined"]


class AdminReviewSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    movie_id = serializers.IntegerField()
    movie_title = serializers.CharField()
    stars = serializers.IntegerField()
    comment = serializers.CharField()
    user_display_name = serializers.CharField()
    user_id = serializers.IntegerField()
    is_hidden = serializers.BooleanField()
    created_at = serializers.DateTimeField()
