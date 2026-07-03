import os

from django.shortcuts import get_object_or_404
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.activity.services import log_activity
from apps.movies.models import Movie

from .models import MovieDownload
from .serializers import MovieDownloadSerializer
from .services import generate_presigned_download_url


class MovieDownloadListView(ListAPIView):
    serializer_class = MovieDownloadSerializer

    def get_queryset(self):
        movie = get_object_or_404(Movie, pk=self.kwargs["movie_id"])
        return movie.downloadable_files.all()


class DownloadFileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, file_id):
        download = get_object_or_404(MovieDownload, pk=file_id)

        log_activity(
            user_id=request.user.id,
            event_type="download",
            metadata={
                "movie_id": download.movie_id,
                "file_id": download.id,
                "label": download.label,
                "ip": request.META.get("REMOTE_ADDR"),
                "user_agent": request.META.get("HTTP_USER_AGENT", ""),
            },
        )

        filename = os.path.basename(download.file.name)
        signed_url = generate_presigned_download_url(key=download.file.name, filename=filename)

        return Response({"url": signed_url, "label": download.label})
