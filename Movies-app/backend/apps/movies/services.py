"""Movie search: Postgres-first, falling back to TMDB and caching results.

Search flow:
1. Look for a local match (title icontains + exact release_year if given).
2. If nothing local and a TMDB API key is configured, query TMDB, normalize
   the results, and upsert them into Postgres (tagged with tmdb_id) so a
   repeat search never has to call TMDB again.
3. Admin-created/edited rows (is_admin_override=True) are never clobbered by
   a re-sync - TMDB is only used to fill in rows we don't already have.
"""

import requests
from django.conf import settings

from .models import Movie

TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500"


class TMDBError(Exception):
    pass


def _tmdb_get(path: str, params: dict | None = None) -> dict:
    response = requests.get(
        f"{settings.TMDB_BASE_URL}{path}",
        params=params or {},
        headers={"Authorization": f"Bearer {settings.TMDB_API_KEY}"},
        timeout=10,
    )
    if response.status_code != 200:
        raise TMDBError(f"TMDB request to {path} failed: {response.status_code}")
    return response.json()


def _fetch_trailer_key(tmdb_movie_id: int) -> str:
    try:
        data = _tmdb_get(f"/movie/{tmdb_movie_id}/videos")
    except TMDBError:
        return ""
    for video in data.get("results", []):
        if video.get("site") == "YouTube" and video.get("type") == "Trailer":
            return video.get("key", "")
    return ""


def _upsert_from_tmdb_result(result: dict) -> Movie | None:
    release_date = result.get("release_date") or ""
    if not release_date:
        return None
    release_year = int(release_date[:4])

    movie, created = Movie.objects.get_or_create(
        tmdb_id=result["id"],
        defaults={
            "title": result.get("title", ""),
            "release_year": release_year,
            "description": result.get("overview", ""),
            "poster_url": (
                f"{TMDB_IMAGE_BASE}{result['poster_path']}"
                if result.get("poster_path")
                else ""
            ),
        },
    )
    if created:
        movie.trailer_key = _fetch_trailer_key(result["id"])
        movie.save(update_fields=["trailer_key"])
    return movie


def search_movies(query: str, year: int | None = None, limit: int = 20) -> list[Movie]:
    local_qs = Movie.objects.filter(title__icontains=query)
    if year:
        local_qs = local_qs.filter(release_year=year)
    local_results = list(local_qs[:limit])

    if local_results or not settings.TMDB_API_KEY:
        return local_results

    params = {"query": query, "include_adult": False}
    if year:
        params["year"] = year

    try:
        data = _tmdb_get("/search/movie", params)
    except TMDBError:
        return []

    movies = []
    for result in data.get("results", [])[:limit]:
        movie = _upsert_from_tmdb_result(result)
        if movie:
            movies.append(movie)
    return movies
