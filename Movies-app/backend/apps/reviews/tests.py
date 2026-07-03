from bson import ObjectId
import pytest
from django.contrib.auth import get_user_model
from django.core.management import call_command

from apps.movies.models import Movie
from apps.reviews.models import Review
from apps.reviews.services import (
    DuplicateReviewError,
    create_review,
    delete_review,
    hydrate_review,
    reviews_with_comments,
    update_review,
)
from config.mongo import mongo_db

User = get_user_model()


@pytest.fixture
def movie(db):
    return Movie.objects.create(title="Test Movie", release_year=2022)


@pytest.fixture
def user(db):
    return User.objects.create_user(email="reviewer@example.com", password="pw123456!")


@pytest.mark.django_db
def test_create_review_writes_both_stores_and_links_them(movie, user):
    review = create_review(movie=movie, user=user, stars=5, comment_body="Loved it!")

    assert Review.objects.filter(pk=review.pk).exists()
    comment = mongo_db["comments"].find_one({"movie_id": movie.id, "user_id": user.id})
    assert comment is not None
    assert comment["body"] == "Loved it!"
    assert str(comment["_id"]) == review.mongo_comment_id


@pytest.mark.django_db
def test_create_review_updates_movie_aggregate_rating(movie, user):
    create_review(movie=movie, user=user, stars=4, comment_body="Good")
    movie.refresh_from_db()
    assert movie.rating_count == 1
    assert float(movie.average_rating) == 4.0

    other = User.objects.create_user(email="second@example.com", password="pw123456!")
    create_review(movie=movie, user=other, stars=2, comment_body="Meh")
    movie.refresh_from_db()
    assert movie.rating_count == 2
    assert float(movie.average_rating) == 3.0


@pytest.mark.django_db
def test_deleting_review_recalculates_rating_and_removes_comment(movie, user):
    review = create_review(movie=movie, user=user, stars=5, comment_body="Loved it!")
    comment_id = review.mongo_comment_id

    delete_review(review)

    movie.refresh_from_db()
    assert movie.rating_count == 0
    assert float(movie.average_rating) == 0.0
    assert mongo_db["comments"].find_one({"_id": ObjectId(comment_id)}) is None


@pytest.mark.django_db
def test_duplicate_review_by_same_user_is_rejected(movie, user):
    create_review(movie=movie, user=user, stars=5, comment_body="First")
    with pytest.raises(DuplicateReviewError):
        create_review(movie=movie, user=user, stars=1, comment_body="Second")

    # the failed attempt's Mongo comment is now an orphan; cleanup should find it
    call_command("cleanup_orphan_comments")
    assert mongo_db["comments"].count_documents({}) == 1


@pytest.mark.django_db
def test_reviews_with_comments_sorts_best_first(movie, user):
    other = User.objects.create_user(email="second@example.com", password="pw123456!")
    create_review(movie=movie, user=user, stars=2, comment_body="Meh")
    create_review(movie=movie, user=other, stars=5, comment_body="Amazing")

    results = reviews_with_comments(movie, sort="best")

    assert [r["stars"] for r in results] == [5, 2]
    assert results[0]["comment"] == "Amazing"


@pytest.mark.django_db
def test_update_review_changes_comment_and_stars(movie, user):
    review = create_review(movie=movie, user=user, stars=3, comment_body="Okay")
    update_review(review=review, stars=5, comment_body="Actually great")

    hydrated = hydrate_review(review)
    assert hydrated["stars"] == 5
    assert hydrated["comment"] == "Actually great"
    movie.refresh_from_db()
    assert float(movie.average_rating) == 5.0
