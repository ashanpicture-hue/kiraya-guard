"""Supabase Postgres persistence helper with graceful fallback to in-memory."""

from __future__ import annotations

import logging
import os
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

_SUPABASE_URL = os.getenv("SUPABASE_URL", "")
_SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
_CLIENT = None


def get_supabase():
    global _CLIENT
    if _CLIENT is not None:
        return _CLIENT
    if not (_SUPABASE_URL and _SUPABASE_SERVICE_KEY):
        return None
    try:
        from supabase import create_client
        _CLIENT = create_client(_SUPABASE_URL, _SUPABASE_SERVICE_KEY)
        return _CLIENT
    except Exception as exc:
        logger.warning("Supabase client init failed: %s", exc)
        return None


def save_case_db(case_id: str, data: Dict[str, Any]) -> bool:
    client = get_supabase()
    if client is None:
        return False
    try:
        client.table("cases").upsert({"id": case_id, **data}).execute()
        return True
    except Exception as exc:
        logger.warning("Supabase save_case_db failed: %s", exc)
        return False


def get_case_db(case_id: str) -> Optional[Dict[str, Any]]:
    client = get_supabase()
    if client is None:
        return None
    try:
        res = client.table("cases").select("*").eq("id", case_id).single().execute()
        return res.data
    except Exception:
        return None


def list_cases_db() -> Optional[List[Dict[str, Any]]]:
    client = get_supabase()
    if client is None:
        return None
    try:
        res = client.table("cases").select("*").order("server_timestamp", desc=True).limit(50).execute()
        return res.data or []
    except Exception:
        return None


def delete_case_db(case_id: str) -> bool:
    client = get_supabase()
    if client is None:
        return False
    try:
        client.table("cases").delete().eq("id", case_id).execute()
        return True
    except Exception as exc:
        logger.warning("Supabase delete_case_db failed: %s", exc)
        return False


def delete_user_account_db(user_id: str) -> bool:
    client = get_supabase()
    if client is None:
        return False
    try:
        client.table("cases").delete().eq("user_id", user_id).execute()
        client.auth.admin.delete_user(user_id)
        return True
    except Exception as exc:
        logger.warning("Supabase delete_user_account_db failed: %s", exc)
        return False
