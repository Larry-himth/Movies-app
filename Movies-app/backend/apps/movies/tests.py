import pytest

from apps.movies.models import Movie
from apps.movies.services import search_movies

TMDB_SEARCH_RESPONSE = {
    "results": [
        {
            "id": 27205,
            "title": "Inception",
            "overview": "A thief who steals corporate secrets through dream-sharing technology.",
            "release_date": "2010-07-15",
            "poster_path": "/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",
        }
    ]
}
TMDB_VIDEOS_RESPONSE = {
    "results": [
        {"site": "YouTube", "type": "Trailer", "key": "YoHD9XEInc0"},
    ]
}


@pytest.mark.django_db
def test_search_hits_tmdb_and_caches_result(settings, requests_mock):
    settings.TMDB_API_KEY = "test-key"
    search_mock = requests_mock.get(
        f"{settings.TMDB_BASE_URL}/search/movie", json=TMDB_SEARCH_RESPONSE
    )
    requests_mock.get(
        f"{settings.TMDB_BASE_URL}/movie/27205/videos", json=TMDB_VIDEOS_RESPONSE
    )

    results = search_movies("Inception", year=2010)

    assert len(results) == 1
    movie = Movie.objects.get(tmdb_id=27205)
    assert movie.title == "Inception"
    assert movie.release_year == 2010
    assert movie.trailer_key == "YoHD9XEInc0"
    assert search_mock.call_count == 1


@pytest.mark.django_db
def test_repeat_search_does_not_call_tmdb_again(settings, requests_mock):
    settings.TMDB_API_KEY = "test-key"
    search_mock = requests_mock.get(
        f"{settings.TMDB_BASE_URL}/search/movie", json=TMDB_SEARCH_RESPONSE
    )
    requests_mock.get(
        f"{settings.TMDB_BASE_URL}/movie/27205/videos", json=TMDB_VIDEOS_RESPONSE
    )

    search_movies("Inception", year=2010)
    results = search_movies("Inception", year=2010)

    assert len(results) == 1
    assert search_mock.call_count == 1  # second search served from Postgres only


@pytest.mark.django_db
def test_search_without_tmdb_key_only_searches_local_catalog(settings, requests_mock):
    settings.TMDB_API_KEY = ""
    Movie.objects.create(title="Custom Admin Movie", release_year=2020)

    results = search_movies("Custom")

    assert len(results) == 1
    assert requests_mock.call_count == 0


@pytest.mark.django_db
def test_admin_override_is_not_touched_by_tmdb_upsert(settings, requests_mock):
    settings.TMDB_API_KEY = "test-key"
    Movie.objects.create(
        tmdb_id=27205,
        title="Inception (edited by admin)",
        release_year=2010,
        is_admin_override=True,
    )
    requests_mock.get(
        f"{settings.TMDB_BASE_URL}/search/movie", json=TMDB_SEARCH_RESPONSE
    )

    results = search_movies("Inception", year=2010)

    assert len(results) == 1
    assert results[0].title == "Inception (edited by admin)"
