"""Cloudflare R2 image storage (S3-compatible via boto3) with graceful fallback."""

from __future__ import annotations

import base64
import logging
import os
import uuid
from typing import Optional

logger = logging.getLogger(__name__)

_R2_ACCOUNT_ID = os.getenv("R2_ACCOUNT_ID", "")
_R2_ACCESS_KEY_ID = os.getenv("R2_ACCESS_KEY_ID", "")
_R2_SECRET_ACCESS_KEY = os.getenv("R2_SECRET_ACCESS_KEY", "")
_R2_BUCKET = os.getenv("R2_BUCKET_NAME", "kiraya-guard-images")
_R2_PUBLIC_URL = os.getenv("R2_PUBLIC_URL", "")


def _get_s3_client():
    if not (_R2_ACCOUNT_ID and _R2_ACCESS_KEY_ID and _R2_SECRET_ACCESS_KEY):
        return None
    try:
        import boto3
        return boto3.client(
            "s3",
            endpoint_url=f"https://{_R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
            aws_access_key_id=_R2_ACCESS_KEY_ID,
            aws_secret_access_key=_R2_SECRET_ACCESS_KEY,
            region_name="auto",
        )
    except Exception as exc:
        logger.warning("R2 client init failed: %s", exc)
        return None


def upload_base64_image(image_b64: str, prefix: str = "uploads") -> Optional[str]:
    """Upload a base64 JPEG to Cloudflare R2 and return its public/object key URL."""
    client = _get_s3_client()
    if client is None:
        return None

    try:
        if "," in image_b64 and image_b64.startswith("data:"):
            image_b64 = image_b64.split(",", 1)[1]
        raw = base64.b64decode(image_b64)
        key = f"{prefix}/{uuid.uuid4().hex}.jpg"
        client.put_object(
            Bucket=_R2_BUCKET,
            Key=key,
            Body=raw,
            ContentType="image/jpeg",
        )
        if _R2_PUBLIC_URL:
            return f"{_R2_PUBLIC_URL.rstrip('/')}/{key}"
        return key
    except Exception as exc:
        logger.warning("R2 upload failed: %s", exc)
        return None
