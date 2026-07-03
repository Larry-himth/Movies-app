import pytest
from bson import ObjectId
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.movies.models import Movie
from apps.reviews.models import Review
from apps.reviews.services import create_review
from config.mongo import mongo_db

User = get_user_model()


@pytest.fixture
def admin(db):
    return User.objects.create_superuser(email="admin@example.com", password="pw123456!")


@pytest.fixture
def regular_user(db):
    return User.objects.create_user(email="regular@example.com", password="pw123456!")


@pytest.fixture
def admin_client(admin):
    client = APIClient()
    client.force_authenticate(user=admin)
    return client


@pytest.fixture
def movie(db):
    return Movie.objects.create(title="Admin Test Movie", release_year=2020)


# --- permission gating ---


@pytest.mark.django_db
@pytest.mark.parametrize(
    "method,url",
    [
        ("get", "/api/admin/movies/"),
        ("get", "/api/admin/users/"),
        ("get", "/api/admin/reviews/"),
    ],
)
def test_non_staff_user_gets_403(regular_user, method, url):
    client = APIClient()
    client.force_authenticate(user=regular_user)
    response = getattr(client, method)(url)
    assert response.status_code == 403


@pytest.mark.django_db
def test_anonymous_user_gets_401(movie):
    client = APIClient()
    response = client.get("/api/admin/movies/")
    assert response.status_code == 401


# --- movies CRUD ---


@pytest.mark.django_db
def test_admin_movie_crud_round_trip(admin_client):
    create_resp = admin_client.post(
        "/api/admin/movies/",
        {"title": "New Movie", "release_year": 2023, "description": "desc"},
        format="json",
    )
    assert create_resp.status_code == 201
    movie_id = create_resp.data["id"]
    assert create_resp.data["is_admin_override"] is True

    edit_resp = admin_client.patch(
        f"/api/admin/movies/{movie_id}/", {"title": "Edited Title"}, format="json"
    )
    assert edit_resp.status_code == 200
    assert edit_resp.data["title"] == "Edited Title"

    get_resp = admin_client.get(f"/api/admin/movies/{movie_id}/")
    assert get_resp.data["title"] == "Edited Title"

    delete_resp = admin_client.delete(f"/api/admin/movies/{movie_id}/")
    assert delete_resp.status_code == 204
    assert not Movie.objects.filter(pk=movie_id).exists()


# --- users CRUD ---


@pytest.mark.django_db
def test_admin_can_deactivate_and_grant_staff_to_other_user(admin_client, regular_user):
    response = admin_client.patch(
        f"/api/admin/users/{regular_user.id}/",
        {"is_active": False, "is_staff": True},
        format="json",
    )
    assert response.status_code == 200
    regular_user.refresh_from_db()
    assert regular_user.is_active is False
    assert regular_user.is_staff is True


@pytest.mark.django_db
def test_admin_cannot_deactivate_own_account(admin_client, admin):
    response = admin_client.patch(
        f"/api/admin/users/{admin.id}/", {"is_active": False}, format="json"
    )
    assert response.status_code == 403
    admin.refresh_from_db()
    assert admin.is_active is True


@pytest.mark.django_db
def test_admin_cannot_delete_own_account(admin_client, admin):
    response = admin_client.delete(f"/api/admin/users/{admin.id}/")
    assert response.status_code == 403
    assert User.objects.filter(pk=admin.id).exists()


@pytest.mark.django_db
def test_admin_can_delete_other_user(admin_client, regular_user):
    response = admin_client.delete(f"/api/admin/users/{regular_user.id}/")
    assert response.status_code == 204
    assert not User.objects.filter(pk=regular_user.id).exists()


# --- feedback moderation ---


@pytest.mark.django_db
def test_hiding_review_removes_it_from_public_view_and_updates_rating(
    admin_client, movie, regular_user
):
    review = create_review(movie=movie, user=regular_user, stars=5, comment_body="Great!")
    movie.refresh_from_db()
    assert float(movie.average_rating) == 5.0

    response = admin_client.patch(
        f"/api/admin/reviews/{review.id}/", {"is_hidden": True}, format="json"
    )
    assert response.status_code == 200
    assert response.data["is_hidden"] is True

    review.refresh_from_db()
    assert review.is_hidden is True
    mongo_comment = mongo_db["comments"].find_one({"_id": ObjectId(review.mongo_comment_id)})
    assert mongo_comment["is_hidden"] is True

    movie.refresh_from_db()
    assert movie.rating_count == 0
    assert float(movie.average_rating) == 0.0

    public_client = APIClient()
    public_response = public_client.get(f"/api/movies/{movie.id}/reviews/")
    assert public_response.data == []


@pytest.mark.django_db
def test_admin_review_list_includes_movie_title_and_hidden_flag(admin_client, movie, regular_user):
    create_review(movie=movie, user=regular_user, stars=3, comment_body="Fine")

    response = admin_client.get("/api/admin/reviews/")

    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["movie_title"] == movie.title
    assert response.data[0]["is_hidden"] is False
