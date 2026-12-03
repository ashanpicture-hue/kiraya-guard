"""Tigris Data object storage (S3-compatible via boto3) with tenant segregation."""

from __future__ import annotations

import base64
import logging
import os
import uuid
from typing import Optional

logger = logging.getLogger(__name__)

_TIGRIS_ENDPOINT = os.getenv("AWS_ENDPOINT_URL_S3") or os.getenv(
    "TIGRIS_ENDPOINT_URL", "https://fly.storage.tigris.dev"
)
_TIGRIS_ACCESS_KEY = os.getenv("AWS_ACCESS_KEY_ID") or os.getenv("TIGRIS_ACCESS_KEY_ID", "")
_TIGRIS_SECRET_KEY = os.getenv("AWS_SECRET_ACCESS_KEY") or os.getenv("TIGRIS_SECRET_ACCESS_KEY", "")
_TIGRIS_BUCKET = os.getenv("BUCKET_NAME") or os.getenv("TIGRIS_BUCKET_NAME", "kiraya-guard-images")
_TIGRIS_PUBLIC_URL = os.getenv("TIGRIS_PUBLIC_URL", "")


def _get_s3_client():
    if not (_TIGRIS_ACCESS_KEY and _TIGRIS_SECRET_KEY):
        return None
    try:
        import boto3
        return boto3.client(
            "s3",
            endpoint_url=_TIGRIS_ENDPOINT,
            aws_access_key_id=_TIGRIS_ACCESS_KEY,
            aws_secret_access_key=_TIGRIS_SECRET_KEY,
            region_name="auto",
        )
    except Exception as exc:
        logger.warning("Tigris S3 client init failed: %s", exc)
        return None


def upload_base64_image(
    image_b64: str,
    user_id: str,
    prefix: str = "uploads",
) -> Optional[str]:
    """Upload a base64 JPEG to Tigris under a tenant-segregated prefix."""
    if not user_id:
        raise ValueError("user_id is required for tenant-segregated storage")

    client = _get_s3_client()
    if client is None:
        return None

    try:
        mime_type = "image/jpeg"
        ext = "jpg"
        if "," in image_b64 and image_b64.startswith("data:"):
            header, image_b64 = image_b64.split(",", 1)
            mime_part = header[5:].split(";", 1)[0].strip().lower()
            if mime_part == "image/png":
                mime_type, ext = "image/png", "png"
            elif mime_part == "image/webp":
                mime_type, ext = "image/webp", "webp"
        raw = base64.b64decode(image_b64, validate=True)
        key = f"tenants/{user_id}/{prefix}/{uuid.uuid4().hex}.{ext}"
        client.put_object(
            Bucket=_TIGRIS_BUCKET,
            Key=key,
            Body=raw,
            ContentType=mime_type,
        )
        if _TIGRIS_PUBLIC_URL:
            return f"{_TIGRIS_PUBLIC_URL.rstrip('/')}/{key}"
        return client.generate_presigned_url(
            "get_object",
            Params={"Bucket": _TIGRIS_BUCKET, "Key": key},
            ExpiresIn=604800,
        )
    except Exception as exc:
        logger.warning("Tigris upload failed: %s", exc)
        return None
