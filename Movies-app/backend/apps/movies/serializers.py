from rest_framework import serializers

from .models import Movie


class MovieSerializer(serializers.ModelSerializer):
    class Meta:
        model = Movie
        fields = [
            "id",
            "title",
            "release_year",
            "description",
            "trailer_key",
            "poster_url",
            "average_rating",
            "rating_count",
        ]
        read_only_fields = ["id", "average_rating", "rating_count"]
