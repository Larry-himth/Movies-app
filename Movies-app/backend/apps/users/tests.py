from bson import ObjectId
import pytest
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from apps.movies.models import Movie
from apps.reviews.models import Review
from apps.reviews.services import create_review
from config.mongo import mongo_db

User = get_user_model()


@pytest.fixture
def user(db):
    return User.objects.create_user(email="edituser@example.com", password="pw123456!")


@pytest.fixture
def admin(db):
    return User.objects.create_superuser(email="deladmin@example.com", password="pw123456!")


@pytest.fixture
def client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.mark.django_db
def test_update_display_name_and_email(client_for):
    response = client_for.patch(
        "/api/auth/me/", {"display_name": "New Name", "email": "newemail@example.com"}, format="json"
    )
    assert response.status_code == 200
    assert response.data["display_name"] == "New Name"
    assert response.data["email"] == "newemail@example.com"


@pytest.mark.django_db
def test_update_email_to_existing_address_is_rejected(client_for, admin):
    response = client_for.patch("/api/auth/me/", {"email": admin.email}, format="json")
    assert response.status_code == 400


@pytest.mark.django_db
def test_upload_profile_picture(client_for, user):
    image = SimpleUploadedFile(
        "avatar.gif",
        b"GIF87a\x01\x00\x01\x00\x80\x00\x00\x00\x00\x00\xff\xff\xff!\xf9\x04\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;",
        content_type="image/gif",
    )
    response = client_for.patch("/api/auth/me/", {"profile_picture": image}, format="multipart")
    assert response.status_code == 200
    user.refresh_from_db()
    assert user.profile_picture.name


@pytest.mark.django_db
def test_regular_user_can_delete_own_account(client_for, user):
    response = client_for.delete("/api/auth/me/")
    assert response.status_code == 204
    assert not User.objects.filter(pk=user.pk).exists()


@pytest.mark.django_db
def test_admin_cannot_delete_own_account_via_self_service(admin):
    client = APIClient()
    client.force_authenticate(user=admin)
    response = client.delete("/api/auth/me/")
    assert response.status_code == 403
    assert User.objects.filter(pk=admin.pk).exists()


@pytest.mark.django_db
def test_deleting_account_cleans_up_reviews_and_recalculates_rating(client_for, user):
    movie = Movie.objects.create(title="Delete Test Movie", release_year=2021)
    review = create_review(movie=movie, user=user, stars=5, comment_body="Great!")
    comment_id = review.mongo_comment_id

    response = client_for.delete("/api/auth/me/")

    assert response.status_code == 204
    assert not Review.objects.filter(pk=review.pk).exists()
    assert mongo_db["comments"].find_one({"_id": ObjectId(comment_id)}) is None
    movie.refresh_from_db()
    assert movie.rating_count == 0
