"""Dual-store review logic: star ratings live in Postgres, comment bodies in
MongoDB. There is no cross-database transaction, so writes are carefully
ordered to make the only possible failure mode a harmless orphan:

  create: write the Mongo comment FIRST, then the Postgres Review row that
          references it. If the Postgres write then fails, the Mongo doc is
          simply never referenced by anything - orphaned but harmless, and
          findable later by `cleanup_orphan_comments`.
  update: update the Mongo comment body first (in place, same _id - the
          Postgres reference never goes stale), then touch the Postgres row.
  delete: delete the Postgres row first (so the review disappears from the
          app immediately), then delete its Mongo comment.
"""

from datetime import datetime, timezone

from bson import ObjectId
from django.db import IntegrityError, transaction
from django.db.models import Avg, Count

from apps.notifications.services import create_notification
from config.mongo import mongo_db

from .models import Review


class DuplicateReviewError(Exception):
    pass


def _comments_collection():
    return mongo_db["comments"]


def _recalculate_movie_rating(movie):
    stats = Review.objects.filter(movie=movie, is_hidden=False).aggregate(
        avg=Avg("stars"), count=Count("id")
    )
    movie.average_rating = round(stats["avg"] or 0, 2)
    movie.rating_count = stats["count"] or 0
    movie.save(update_fields=["average_rating", "rating_count"])


def create_review(*, movie, user, stars: int, comment_body: str) -> Review:
    now = datetime.now(timezone.utc)
    comment_id = _comments_collection().insert_one(
        {
            "movie_id": movie.id,
            "user_id": user.id,
            "body": comment_body,
            "is_hidden": False,
            "created_at": now,
            "updated_at": now,
        }
    ).inserted_id

    try:
        with transaction.atomic():
            review = Review.objects.create(
                movie=movie, user=user, stars=stars, mongo_comment_id=str(comment_id)
            )
    except IntegrityError as exc:
        # Postgres write failed (e.g. duplicate review) - the Mongo doc above
        # is now an orphan, cleaned up later by cleanup_orphan_comments.
        raise DuplicateReviewError(
            "You've already reviewed this movie."
        ) from exc

    _recalculate_movie_rating(movie)
    return review


def update_review(*, review: Review, stars: int | None, comment_body: str | None) -> Review:
    if comment_body is not None:
        _comments_collection().update_one(
            {"_id": ObjectId(review.mongo_comment_id)},
            {"$set": {"body": comment_body, "updated_at": datetime.now(timezone.utc)}},
        )
    if stars is not None:
        review.stars = stars
        review.save(update_fields=["stars", "updated_at"])
        _recalculate_movie_rating(review.movie)
    return review


def delete_review(review: Review) -> None:
    movie = review.movie
    comment_id = review.mongo_comment_id
    review.delete()
    _comments_collection().delete_one({"_id": ObjectId(comment_id)})
    _recalculate_movie_rating(movie)


def _hydrate(review: Review, comment: dict) -> dict:
    return {
        "id": review.id,
        "stars": review.stars,
        "comment": comment.get("body", ""),
        "user_display_name": review.user.display_name or review.user.email,
        "user_id": review.user_id,
        "created_at": review.created_at,
    }


def reviews_with_comments(movie, *, sort: str = "best", limit: int | None = None) -> list[dict]:
    qs = Review.objects.filter(movie=movie, is_hidden=False).select_related("user")
    qs = qs.order_by("-stars", "-created_at") if sort == "best" else qs.order_by("-created_at")
    if limit:
        qs = qs[:limit]
    reviews = list(qs)

    comment_ids = [ObjectId(r.mongo_comment_id) for r in reviews]
    comments_by_id = {
        str(doc["_id"]): doc
        for doc in _comments_collection().find({"_id": {"$in": comment_ids}})
    }

    return [_hydrate(review, comments_by_id.get(review.mongo_comment_id, {})) for review in reviews]


def hydrate_review(review: Review) -> dict:
    review = Review.objects.select_related("user").get(pk=review.pk)
    comment = _comments_collection().find_one({"_id": ObjectId(review.mongo_comment_id)}) or {}
    return _hydrate(review, comment)


def all_reviews_for_moderation() -> list[dict]:
    """All reviews across every movie, including hidden ones - for the admin
    feedback moderation view."""
    reviews = list(
        Review.objects.select_related("user", "movie").order_by("-created_at")
    )
    comment_ids = [ObjectId(r.mongo_comment_id) for r in reviews]
    comments_by_id = {
        str(doc["_id"]): doc
        for doc in _comments_collection().find({"_id": {"$in": comment_ids}})
    }

    results = []
    for review in reviews:
        comment = comments_by_id.get(review.mongo_comment_id, {})
        entry = _hydrate(review, comment)
        entry["movie_id"] = review.movie_id
        entry["movie_title"] = review.movie.title
        entry["is_hidden"] = review.is_hidden
        results.append(entry)
    return results


def set_review_hidden(review: Review, hidden: bool) -> dict:
    review.is_hidden = hidden
    review.save(update_fields=["is_hidden", "updated_at"])
    _comments_collection().update_one(
        {"_id": ObjectId(review.mongo_comment_id)}, {"$set": {"is_hidden": hidden}}
    )
    _recalculate_movie_rating(review.movie)

    create_notification(
        user_id=review.user_id,
        type="review_hidden" if hidden else "review_unhidden",
        title="Your review was hidden" if hidden else "Your review is visible again",
        body=(
            f"A moderator hid your review of \"{review.movie.title}\"."
            if hidden
            else f"Your review of \"{review.movie.title}\" is visible again."
        ),
    )

    entry = hydrate_review(review)
    entry["is_hidden"] = review.is_hidden
    entry["movie_id"] = review.movie_id
    return entry
