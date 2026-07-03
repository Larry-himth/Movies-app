from django.conf import settings
from django.db import models

from apps.movies.models import Movie


class MovieDownload(models.Model):
    """A file an admin has uploaded (and has the rights to distribute) for a
    movie - e.g. a demo clip or licensed short film. Never a pirated copy of
    the full commercial film."""

    movie = models.ForeignKey(Movie, related_name="downloadable_files", on_delete=models.CASCADE)
    file = models.FileField(upload_to="movie-downloads/")
    label = models.CharField(max_length=255)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    file_size_bytes = models.BigIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.label} ({self.movie.title})"

    def save(self, *args, **kwargs):
        if self.file and not self.file_size_bytes:
            self.file_size_bytes = self.file.size
        super().save(*args, **kwargs)
