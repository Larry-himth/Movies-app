from rest_framework import serializers

from .models import MovieDownload


class MovieDownloadSerializer(serializers.ModelSerializer):
    class Meta:
        model = MovieDownload
        fields = ["id", "label", "file_size_bytes", "created_at"]
