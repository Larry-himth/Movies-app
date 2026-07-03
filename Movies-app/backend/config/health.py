from django.db import connections
from django.db.utils import OperationalError
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from config.mongo import get_mongo_client


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    status = {"postgres": "ok", "mongo": "ok"}
    http_status = 200

    try:
        connections["default"].cursor()
    except OperationalError as exc:
        status["postgres"] = f"error: {exc}"
        http_status = 503

    try:
        get_mongo_client().admin.command("ping")
    except Exception as exc:  # pymongo raises various error subclasses
        status["mongo"] = f"error: {exc}"
        http_status = 503

    return Response(status, status=http_status)
