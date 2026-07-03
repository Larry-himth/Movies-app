import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.movies.models import Movie
from apps.reviews.services import create_review, set_review_hidden
from config.mongo import mongo_db

from .services import create_notification, list_notifications, mark_read

User = get_user_model()


@pytest.fixture
def user(db):
    return User.objects.create_user(email="notif@example.com", password="pw123456!")


@pytest.mark.django_db
def test_create_and_list_notification(user):
    create_notification(user_id=user.id, type="test", title="Hello", body="World")

    notifications = list_notifications(user.id)

    assert len(notifications) == 1
    assert notifications[0]["title"] == "Hello"
    assert notifications[0]["is_read"] is False


@pytest.mark.django_db
def test_mark_read(user):
    create_notification(user_id=user.id, type="test", title="Hello", body="World")
    notification_id = list_notifications(user.id)[0]["id"]

    found = mark_read(user_id=user.id, notification_id=notification_id)

    assert found is True
    assert list_notifications(user.id)[0]["is_read"] is True


@pytest.mark.django_db
def test_mark_read_wrong_user_fails(user):
    create_notification(user_id=user.id, type="test", title="Hello", body="World")
    notification_id = list_notifications(user.id)[0]["id"]
    other = User.objects.create_user(email="other@example.com", password="pw123456!")

    found = mark_read(user_id=other.id, notification_id=notification_id)

    assert found is False


@pytest.mark.django_db
def test_hiding_review_notifies_author(user):
    movie = Movie.objects.create(title="Notif Movie", release_year=2022)
    review = create_review(movie=movie, user=user, stars=5, comment_body="Great")

    set_review_hidden(review, True)

    notifications = list_notifications(user.id)
    assert any(n["type"] == "review_hidden" for n in notifications)


# --- API endpoints ---


@pytest.mark.django_db
def test_notifications_list_requires_auth():
    client = APIClient()
    response = client.get("/api/notifications/")
    assert response.status_code == 401


@pytest.mark.django_db
def test_notifications_list_and_mark_read_via_api(user):
    create_notification(user_id=user.id, type="test", title="Hi", body="There")
    client = APIClient()
    client.force_authenticate(user=user)

    list_response = client.get("/api/notifications/")
    assert list_response.status_code == 200
    assert len(list_response.data) == 1
    notification_id = list_response.data[0]["id"]

    read_response = client.patch(f"/api/notifications/{notification_id}/read/")
    assert read_response.status_code == 204

    list_response_2 = client.get("/api/notifications/")
    assert list_response_2.data[0]["is_read"] is True


@pytest.mark.django_db
def test_mark_read_unknown_id_returns_404(user):
    client = APIClient()
    client.force_authenticate(user=user)
    response = client.patch("/api/notifications/000000000000000000000000/read/")
    assert response.status_code == 404


@pytest.mark.django_db
def test_mark_read_malformed_id_returns_404(user):
    client = APIClient()
    client.force_authenticate(user=user)
    response = client.patch("/api/notifications/not-an-object-id/read/")
    assert response.status_code == 404
