from datetime import datetime, timezone

from config.mongo import mongo_db


def log_activity(*, user_id: int | None, event_type: str, metadata: dict) -> None:
    mongo_db["activity_logs"].insert_one(
        {
            "user_id": user_id,
            "event_type": event_type,
            "metadata": metadata,
            "created_at": datetime.now(timezone.utc),
        }
    )
