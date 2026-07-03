from django.core.management.base import BaseCommand

from apps.reviews.models import Review
from config.mongo import mongo_db


class Command(BaseCommand):
    help = (
        "Finds MongoDB comment docs with no referencing Postgres Review row "
        "(the only failure mode of the Mongo-then-Postgres write ordering) "
        "and deletes them."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Report orphans without deleting them.",
        )

    def handle(self, *args, dry_run, **options):
        referenced_ids = set(Review.objects.values_list("mongo_comment_id", flat=True))
        comments = mongo_db["comments"]

        orphan_ids = [
            doc["_id"] for doc in comments.find({}, {"_id": 1}) if str(doc["_id"]) not in referenced_ids
        ]

        if not orphan_ids:
            self.stdout.write(self.style.SUCCESS("No orphan comments found."))
            return

        if dry_run:
            self.stdout.write(f"Found {len(orphan_ids)} orphan comment(s) (dry run, not deleted).")
            return

        result = comments.delete_many({"_id": {"$in": orphan_ids}})
        self.stdout.write(self.style.SUCCESS(f"Deleted {result.deleted_count} orphan comment(s)."))
