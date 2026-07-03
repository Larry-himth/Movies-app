from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from apps.movies.models import Movie


class Review(models.Model):
    """The relational half of a review: the star rating and its ownership.

    The comment text lives in MongoDB (see apps.reviews.services), referenced
    here by mongo_comment_id. This row is the source of truth for existence,
    permissions, and rating aggregation.
    """

    movie = models.ForeignKey(Movie, related_name="reviews", on_delete=models.CASCADE)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, related_name="reviews", on_delete=models.CASCADE
    )
    stars = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    mongo_comment_id = models.CharField(max_length=24)
    is_hidden = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-stars", "-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["movie", "user"], name="one_review_per_user_per_movie")
        ]

    def __str__(self):
        return f"{self.user_id} rated {self.movie_id}: {self.stars} stars"
