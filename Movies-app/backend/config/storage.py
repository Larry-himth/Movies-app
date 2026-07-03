"""A drop-in S3Storage that always presigns URLs against the public-facing
MinIO/S3 endpoint rather than the Docker-internal one the backend uses for
actual file I/O (upload/read). Without this, any FileField/ImageField's
`.url` (profile pictures, movie downloads, etc.) would return a
`http://minio:9000/...` URL the browser can never reach.

generate_presigned_url() is a local signature computation - it makes no
network call - so signing against a different endpoint than the one actually
used for I/O is safe and requires no connectivity to the public endpoint.
"""

import boto3
from botocore.config import Config
from django.conf import settings
from storages.backends.s3 import S3Storage
from storages.utils import clean_name


class PublicURLS3Storage(S3Storage):
    def url(self, name, parameters=None, expire=None, http_method=None):
        name = self._normalize_name(clean_name(name))
        params = parameters.copy() if parameters else {}
        params["Bucket"] = self.bucket_name
        params["Key"] = name

        client = boto3.client(
            "s3",
            endpoint_url=settings.MINIO_PUBLIC_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            config=Config(signature_version="s3v4", s3={"addressing_style": "path"}),
        )
        return client.generate_presigned_url(
            "get_object",
            Params=params,
            ExpiresIn=expire if expire is not None else self.querystring_expire,
            HttpMethod=http_method,
        )
