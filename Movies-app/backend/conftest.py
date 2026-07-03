import mongomock
import pytest

import config.mongo as mongo_module


@pytest.fixture(autouse=True)
def use_mongomock(monkeypatch):
    """Swaps the real pymongo client for an in-memory mongomock client so
    tests never touch a live MongoDB instance."""
    fake_client = mongomock.MongoClient()
    monkeypatch.setattr(mongo_module, "_client", fake_client)
    yield fake_client
