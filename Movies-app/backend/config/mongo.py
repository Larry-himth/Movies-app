"""Shared MongoDB client/database handle, built from Django settings.

Usage: `from config.mongo import mongo_db` then `mongo_db.comments.insert_one(...)`.
"""

from django.conf import settings
from pymongo import MongoClient
from pymongo.database import Database

_client: MongoClient | None = None


def get_mongo_client() -> MongoClient:
    global _client
    if _client is None:
        _client = MongoClient(settings.MONGO_URI)
    return _client


def get_mongo_db() -> Database:
    return get_mongo_client()[settings.MONGO_DB_NAME]


class _LazyMongoDB:
    """Defers connecting until first attribute access (e.g. mongo_db.comments)."""

    def __getattr__(self, name):
        return getattr(get_mongo_db(), name)

    def __getitem__(self, name):
        return get_mongo_db()[name]


mongo_db = _LazyMongoDB()
