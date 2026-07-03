from apps.reviews.services import delete_review


def delete_own_account(user) -> None:
    """Deletes a user's account. Reviews are torn down through the normal
    dual-store delete_review() first (so their Mongo comments are cleaned up
    and affected movies' ratings are recalculated), rather than letting
    Postgres's CASCADE silently orphan the Mongo side."""
    for review in list(user.reviews.all()):
        delete_review(review)
    user.delete()
