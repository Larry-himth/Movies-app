import boto3
from botocore.config import Config
from django.conf import settings


def generate_presigned_download_url(*, key: str, filename: str) -> str:
    """Presigns a GET for `key`, signed directly against the public MinIO/S3
    endpoint (not the Docker-internal one the backend uses for real file
    I/O). generate_presigned_url() never makes a network call - it's a local
    signature computation - so this needs no connectivity to the public
    endpoint, just its hostname to embed and sign against. Forces a "Save As"
    download (ResponseContentDisposition) instead of the browser trying to
    play/render the file inline.
    """
    client = boto3.client(
        "s3",
        endpoint_url=settings.MINIO_PUBLIC_ENDPOINT_URL,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        config=Config(signature_version="s3v4", s3={"addressing_style": "path"}),
    )
    return client.generate_presigned_url(
        "get_object",
        Params={
            "Bucket": settings.AWS_STORAGE_BUCKET_NAME,
            "Key": key,
            "ResponseContentDisposition": f'attachment; filename="{filename}"',
        },
        ExpiresIn=settings.AWS_QUERYSTRING_EXPIRE,
    )
