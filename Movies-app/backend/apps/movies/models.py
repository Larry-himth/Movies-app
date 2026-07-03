from django.db import models


class Movie(models.Model):
    tmdb_id = models.IntegerField(unique=True, null=True, blank=True)
    title = models.CharField(max_length=255)
    release_year = models.PositiveSmallIntegerField()
    description = models.TextField(blank=True)
    trailer_key = models.CharField(max_length=64, blank=True)  # YouTube video key
    poster_url = models.URLField(blank=True)
    average_rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    rating_count = models.PositiveIntegerField(default=0)
    # True once an admin has hand-edited this row; a TMDB re-sync must not clobber it.
    is_admin_override = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-average_rating", "title"]
        indexes = [models.Index(fields=["title", "release_year"])]

    def __str__(self):
        return f"{self.title} ({self.release_year})"
