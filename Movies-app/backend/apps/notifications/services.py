from datetime import datetime, timezone

from bson import ObjectId

from config.mongo import mongo_db


def _collection():
    return mongo_db["notifications"]


def create_notification(*, user_id: int, type: str, title: str, body: str) -> None:
    _collection().insert_one(
        {
            "user_id": user_id,
            "type": type,
            "title": title,
            "body": body,
            "is_read": False,
            "created_at": datetime.now(timezone.utc),
        }
    )


def list_notifications(user_id: int) -> list[dict]:
    docs = _collection().find({"user_id": user_id}).sort("created_at", -1).limit(50)
    return [
        {
            "id": str(doc["_id"]),
            "type": doc["type"],
            "title": doc["title"],
            "body": doc["body"],
            "is_read": doc["is_read"],
            "created_at": doc["created_at"],
        }
        for doc in docs
    ]


def mark_read(*, user_id: int, notification_id: str) -> bool:
    result = _collection().update_one(
        {"_id": ObjectId(notification_id), "user_id": user_id},
        {"$set": {"is_read": True}},
    )
    return result.matched_count > 0
