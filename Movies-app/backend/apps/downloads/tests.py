from urllib.parse import parse_qs, urlsplit

import pytest
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from rest_framework.test import APIClient

from apps.movies.models import Movie
from config.mongo import mongo_db

from .models import MovieDownload
from .services import generate_presigned_download_url

User = get_user_model()


def test_generate_presigned_download_url_signs_against_public_endpoint(settings):
    settings.MINIO_PUBLIC_ENDPOINT_URL = "http://localhost:9000"
    settings.AWS_STORAGE_BUCKET_NAME = "movie-downloads"

    url = generate_presigned_download_url(key="movie-downloads/clip.mp4", filename="clip.mp4")

    parts = urlsplit(url)
    assert f"{parts.scheme}://{parts.netloc}" == "http://localhost:9000"
    assert "movie-downloads/clip.mp4" in parts.path
    query = parse_qs(parts.query)
    assert query["response-content-disposition"] == ['attachment; filename="clip.mp4"']
    assert "X-Amz-Signature" in query  # SigV4


def test_generate_presigned_download_url_uses_configured_expiry(settings):
    settings.MINIO_PUBLIC_ENDPOINT_URL = "http://localhost:9000"
    settings.AWS_QUERYSTRING_EXPIRE = 123

    url = generate_presigned_download_url(key="k.mp4", filename="k.mp4")

    query = parse_qs(urlsplit(url).query)
    assert query["X-Amz-Expires"] == ["123"]


@pytest.fixture
def movie(db):
    return Movie.objects.create(title="Test Movie", release_year=2022)


@pytest.fixture
def user(db):
    return User.objects.create_user(email="downloader@example.com", password="pw123456!")


@pytest.fixture
def admin_user(db):
    return User.objects.create_superuser(email="admin2@example.com", password="pw123456!")


@pytest.fixture
def download(db, movie, admin_user, settings, tmp_path):
    settings.STORAGES = {
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }
    settings.MEDIA_ROOT = str(tmp_path)
    settings.MEDIA_URL = "/media/"
    d = MovieDownload(movie=movie, label="Clip", uploaded_by=admin_user)
    d.file.save("clip.mp4", ContentFile(b"video bytes"), save=True)
    return d


@pytest.mark.django_db
def test_download_requires_authentication(download):
    client = APIClient()
    response = client.get(f"/api/downloads/{download.id}/")
    assert response.status_code == 401


@pytest.mark.django_db
def test_download_returns_url_and_logs_activity(download, user):
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/downloads/{download.id}/")

    assert response.status_code == 200
    assert "url" in response.data

    log = mongo_db["activity_logs"].find_one({"event_type": "download"})
    assert log is not None
    assert log["user_id"] == user.id
    assert log["metadata"]["file_id"] == download.id
    assert log["metadata"]["movie_id"] == download.movie_id
