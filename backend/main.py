import asyncio
import base64
import json
import os
import time
import logging
import threading
import uuid
from collections import OrderedDict, defaultdict, deque
from datetime import datetime, timezone
from typing import Annotated, Any, Dict, Optional

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, field_validator
from dotenv import load_dotenv

load_dotenv()

from agents.agreement_agent import run_agreement_agent, run_agreement_agent_async
from agents.inspector_agent import run_inspector_agent
from agents.advocate_agent import run_advocate_agent
from agents.checker_agent import run_checker
from agents.runner_helper import InvalidImageError
from services.supabase_client import (
    save_case_db,
    get_case_db,
    list_cases_db,
    delete_case_db,
    delete_user_account_db,
)
from services.r2_storage import upload_base64_image

_LOG_LEVEL = getattr(logging, os.getenv("LOG_LEVEL", "INFO").upper(), logging.INFO)
logging.basicConfig(level=_LOG_LEVEL)
logger = logging.getLogger(__name__)

app = FastAPI(title="Kiraya Guard Backend")


def _is_production() -> bool:
    return (
        os.getenv("ENVIRONMENT", "").strip().lower() == "production"
        or os.getenv("RAILWAY_ENVIRONMENT", "").strip().lower() == "production"
    )

_CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]

if all("localhost" in o or "127.0.0.1" in o for o in _CORS_ORIGINS):
    logger.warning(
        "[CONFIG] CORS_ORIGINS only contains localhost. "
        "Set CORS_ORIGINS env var on Railway to your Cloudflare Workers URL."
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def _security_headers_middleware(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    if request.url.path.startswith("/cases") or request.url.path.startswith("/account"):
        response.headers.setdefault("Cache-Control", "no-store")
    return response


# ---------------------------------------------------------------------------
# In-memory case store (bounded L1 cache) — wired to Supabase for persistence
# ---------------------------------------------------------------------------
_MAX_MEMORY_CASES = int(os.getenv("MAX_MEMORY_CASES", "500"))
_IN_MEMORY_CASES: OrderedDict[str, Dict[str, Any]] = OrderedDict()


def _cache_put(case_id: str, data: Dict[str, Any]) -> None:
    if case_id in _IN_MEMORY_CASES:
        _IN_MEMORY_CASES.move_to_end(case_id)
    _IN_MEMORY_CASES[case_id] = data
    while len(_IN_MEMORY_CASES) > _MAX_MEMORY_CASES:
        _IN_MEMORY_CASES.popitem(last=False)


def _write_case(case_id: str, data: Dict[str, Any]) -> None:
    data["case_id"] = case_id
    data["server_timestamp"] = datetime.now(timezone.utc).isoformat()
    if not data.get("share_token"):
        data["share_token"] = uuid.uuid4().hex
    _cache_put(case_id, data)               # bounded hot L1 cache
    saved = save_case_db(case_id, data)     # durable Supabase write
    if not saved:
        logger.warning("[CASE] Supabase save failed for case_id=%s — data is in-memory only", case_id)


def _read_case(case_id: str) -> Optional[Dict[str, Any]]:
    hit = _IN_MEMORY_CASES.get(case_id)
    if hit:
        _IN_MEMORY_CASES.move_to_end(case_id)
        return hit
    row = get_case_db(case_id)              # Supabase fallback on cache miss
    if row:
        _cache_put(case_id, row)
    return row


def _list_cases() -> list[Dict[str, Any]]:
    # Try Supabase first; fall back to in-memory
    db_rows = list_cases_db()
    if db_rows is not None:
        return db_rows
    return [
        {"case_id": cid, **payload}
        for cid, payload in _IN_MEMORY_CASES.items()
    ]


def _summarize_case(case: Dict[str, Any]) -> Dict[str, Any]:
    endpoint = case.get("endpoint", "")
    req = case.get("request") or {}
    if case.get("title"):
        title = case["title"]
    elif endpoint == "/inspect":
        title = f"Inspection: {req.get('room') or 'Room'}"
    elif endpoint == "/agreement":
        title = "Tenancy Agreement"
    elif endpoint == "/moveout":
        title = "Move-out Comparison"
    else:
        title = case.get("case_id", "Case")
    return {
        "id": case.get("case_id") or case.get("id"),
        "title": title,
        "endpoint": endpoint,
        "acknowledged": bool(case.get("acknowledged", False)),
        "acknowledged_at": case.get("acknowledged_at"),
        "server_timestamp": case.get("server_timestamp"),
    }


# ---------------------------------------------------------------------------
# Request / response models
# ---------------------------------------------------------------------------
class AgreementRequest(BaseModel):
    agreement_text: Optional[str] = Field(None, max_length=50_000)
    image_base64: Optional[str] = Field(None, max_length=5_000_000)  # ~3.7 MB JPEG
    cf_turnstile_token: Optional[str] = None

    @field_validator("agreement_text")
    @classmethod
    def strip_text(cls, v: Optional[str]) -> Optional[str]:
        return v.strip() if v else v


class InspectRequest(BaseModel):
    room: str = Field(..., max_length=100)
    frames: list[Annotated[str, Field(max_length=5_000_000)]] = Field(..., min_length=1, max_length=15)
    narration: Optional[str] = Field(None, max_length=2_000)


class MoveOutRequest(BaseModel):
    move_in_record: dict
    move_out_record: dict

    @field_validator("move_in_record", "move_out_record")
    @classmethod
    def validate_record_size(cls, v: dict) -> dict:
        if len(json.dumps(v, ensure_ascii=False)) > 500_000:
            raise ValueError("Record payload exceeds 500KB limit.")
        return v


# ---------------------------------------------------------------------------
# Rate limiting (Gemini Free Tier: 15 RPM / 1500 RPD)
# ---------------------------------------------------------------------------
_RPM_LIMIT = int(os.getenv("RATE_LIMIT_RPM", "12"))
_AGREEMENT_FREE_RPM = int(os.getenv("AGREEMENT_FREE_RPM", "5"))
_GLOBAL_RPM_LIMIT = int(os.getenv("GLOBAL_RATE_LIMIT_RPM", "15"))
_IP_WINDOWS: Dict[str, deque] = defaultdict(deque)
_GLOBAL_WINDOW: deque = deque()
_TURNSTILE_SECRET = os.getenv("TURNSTILE_SECRET_KEY", "")

_ip_lock = threading.Lock()


def _check_rate_limit(client_ip: str, limit: Optional[int] = None) -> None:
    effective_limit = _RPM_LIMIT if limit is None else limit
    now = time.time()
    cutoff = now - 60.0

    with _ip_lock:
        # Global Gemini free-tier RPM guard
        while _GLOBAL_WINDOW and _GLOBAL_WINDOW[0] < cutoff:
            _GLOBAL_WINDOW.popleft()
        if len(_GLOBAL_WINDOW) >= _GLOBAL_RPM_LIMIT:
            raise HTTPException(
                status_code=429,
                detail="Service is at capacity (Gemini free-tier limit). Please retry in a minute.",
                headers={"Retry-After": "60"},
            )

        # Per-IP RPM guard
        win = _IP_WINDOWS[client_ip]
        while win and win[0] < cutoff:
            win.popleft()
        if len(win) >= effective_limit:
            raise HTTPException(
                status_code=429,
                detail="Too many requests. Please wait a minute before trying again.",
                headers={"Retry-After": "60"},
            )

        _GLOBAL_WINDOW.append(now)
        win.append(now)

        # Prune stale IPs (after appending so current client_ip is not treated as empty)
        stale_ips = [
            ip for ip, w in _IP_WINDOWS.items()
            if not w or w[-1] < cutoff
        ]
        for ip in stale_ips:
            del _IP_WINDOWS[ip]


def _get_client_ip(request: Request) -> str:
    """Extract client IP, optionally trusting reverse-proxy headers when enabled."""
    if os.getenv("TRUST_PROXY_HEADERS", "").strip().lower() == "true":
        cf_ip = request.headers.get("CF-Connecting-IP", "").strip()
        if cf_ip:
            return cf_ip
        xff = request.headers.get("X-Forwarded-For", "").strip()
        if xff:
            return xff.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


# ---------------------------------------------------------------------------
# Cloudflare Turnstile — async (non-blocking)
# ---------------------------------------------------------------------------
async def _verify_turnstile(token: Optional[str], remote_ip: str) -> None:
    """Verify Cloudflare Turnstile token server-side (async, non-blocking)."""
    if not _TURNSTILE_SECRET:
        if _is_production() and os.getenv("ALLOW_DEV_TURNSTILE_BYPASS", "").strip().lower() != "true":
            logger.error("[TURNSTILE] TURNSTILE_SECRET_KEY not set in production")
            raise HTTPException(status_code=503, detail="Bot verification service not configured.")
        logger.debug("[TURNSTILE] TURNSTILE_SECRET_KEY not set — skipping (dev mode)")
        return
    if not token:
        raise HTTPException(status_code=403, detail="Turnstile verification required.")

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.post(
                "https://challenges.cloudflare.com/turnstile/v0/siteverify",
                data={"secret": _TURNSTILE_SECRET, "response": token, "remoteip": remote_ip},
            )
            result = resp.json()
            logger.debug("[TURNSTILE] siteverify response: %s", result)
            if not result.get("success"):
                raise HTTPException(status_code=403, detail="Turnstile verification failed.")
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning("[TURNSTILE] Verification error: %s", exc)
        raise HTTPException(status_code=503, detail="Turnstile verification unavailable.")


# ---------------------------------------------------------------------------
# Supabase JWT auth
# ---------------------------------------------------------------------------
_SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "")


def _verify_via_supabase_api(credentials: str) -> Optional[dict]:
    """Verify a Supabase JWT (ES256/RS256/HS256) via Supabase Auth API."""
    from services.supabase_client import get_supabase

    sb = get_supabase()
    if sb is None:
        return None
    res = sb.auth.get_user(credentials)
    user = getattr(res, "user", None)
    if user and getattr(user, "id", None):
        return {
            "sub": str(user.id),
            "role": getattr(user, "role", None) or "authenticated",
            "email": getattr(user, "email", None),
        }
    return None


def _verify_bearer(credentials: Optional[str]) -> dict:
    """Verify a Supabase JWT token and return its payload."""
    from services.supabase_client import get_supabase

    if not _SUPABASE_JWT_SECRET and get_supabase() is None:
        if _is_production() and os.getenv("ALLOW_DEV_AUTH_BYPASS", "").strip().lower() != "true":
            logger.error("[AUTH] SUPABASE_JWT_SECRET not set in production")
            raise HTTPException(status_code=503, detail="Authentication service not configured.")
        logger.warning("[AUTH] SUPABASE_JWT_SECRET not set — skipping JWT check (dev mode)")
        return {"sub": "dev", "role": "authenticated"}

    if not credentials:
        raise HTTPException(status_code=401, detail="Authentication required. Please sign in.")

    import hmac
    import hashlib

    try:
        parts = credentials.split(".")
        if len(parts) != 3:
            raise ValueError("bad token shape")

        def _b64url_decode(s: str) -> bytes:
            pad = 4 - len(s) % 4
            return base64.urlsafe_b64decode(s + "=" * (pad % 4))

        header_raw, payload_raw, sig_raw = parts
        header = json.loads(_b64url_decode(header_raw))
        alg = header.get("alg")

        if alg == "HS256" and _SUPABASE_JWT_SECRET:
            signing_input = f"{header_raw}.{payload_raw}".encode()
            expected_sig = hmac.new(
                _SUPABASE_JWT_SECRET.encode(), signing_input, hashlib.sha256
            ).digest()
            actual_sig = _b64url_decode(sig_raw)
            if not hmac.compare_digest(expected_sig, actual_sig):
                raise ValueError("signature mismatch")

            payload = json.loads(_b64url_decode(payload_raw))
            exp = payload.get("exp")
            if exp and time.time() > exp:
                raise ValueError("token expired")
            return payload

        # Asymmetric JWTs (ES256 / RS256) or missing local HS256 secret: verify via Supabase Auth
        verified = _verify_via_supabase_api(credentials)
        if verified:
            return verified
        raise ValueError(f"unsupported alg or invalid token: {alg}")
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning("[AUTH] JWT verification failed: %s", exc)
        raise HTTPException(status_code=401, detail="Invalid or expired session. Please sign in again.")


def _extract_bearer(request: Request) -> Optional[str]:
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return auth[7:].strip()
    return None


def _require_auth(request: Request) -> dict:
    """Dependency — call in guarded endpoints."""
    token = _extract_bearer(request)
    return _verify_bearer(token)


def _optional_auth(request: Request) -> Optional[dict]:
    """Return verified user payload if Bearer token is present, else None."""
    token = _extract_bearer(request)
    if not token:
        return None
    return _verify_bearer(token)


async def _guard_ai_request(
    request: Request,
    turnstile_token: Optional[str] = None,
    rpm_limit: Optional[int] = None,
) -> None:
    client_ip = _get_client_ip(request)
    await _verify_turnstile(turnstile_token, client_ip)
    _check_rate_limit(client_ip, limit=rpm_limit)


# ---------------------------------------------------------------------------
# Sync pipeline helper (wraps sync agents, runs in thread to free event loop)
# ---------------------------------------------------------------------------
def _run_pipeline_sync(endpoint: str, agent_fn, source_material: dict):
    t0 = time.perf_counter()
    logger.debug("[PIPELINE] %s -> Starting agent...", endpoint)
    try:
        agent_output = agent_fn()
        logger.debug("[PIPELINE] %s -> Agent finished in %.2fs", endpoint, time.perf_counter() - t0)
    except InvalidImageError as exc:
        logger.warning("[PIPELINE] %s -> Invalid image rejected: %s", endpoint, exc)
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception as exc:
        elapsed = time.perf_counter() - t0
        logger.exception("[PIPELINE] %s -> Agent FAILED after %.2fs: %s", endpoint, elapsed, exc)
        msg = str(exc)
        is_unavailable = "503" in msg or "UNAVAILABLE" in msg or "429" in msg
        status = 503 if is_unavailable else 500
        detail = (
            "AI service is temporarily busy. Please try again in a moment."
            if is_unavailable
            else "Analysis failed due to an internal error. Please try again."
        )
        raise HTTPException(status_code=status, detail=detail)

    t1 = time.perf_counter()
    logger.debug("[PIPELINE] %s -> Starting checker...", endpoint)
    try:
        checked = run_checker(agent_output, source_material)
        logger.debug(
            "[PIPELINE] %s -> Checker finished in %.2fs (approved=%s, total=%.2fs)",
            endpoint, time.perf_counter() - t1, checked.get("approved"), time.perf_counter() - t0,
        )
        return checked
    except Exception as exc:
        logger.exception("[PIPELINE] %s -> Checker FAILED: %s", endpoint, exc)
        raise HTTPException(status_code=500, detail="Verification failed due to an internal error.")


def _safe_request_dump(req_dict: dict) -> dict:
    """Strip large base64 blobs before storing a request dump (RAM + privacy)."""
    safe = dict(req_dict)
    if "image_base64" in safe and safe["image_base64"]:
        safe["image_base64"] = f"<base64 {len(safe['image_base64'])} chars stripped>"
    if "frames" in safe and isinstance(safe["frames"], list):
        safe["frames"] = [f"<frame_{i} stripped>" for i in range(len(safe["frames"]))]
    return safe


async def _upload_case_images(images: list[str], user_id: Optional[str], prefix: str) -> list[str]:
    """Upload base64 images concurrently to Tigris/R2 and return the resulting URLs."""
    valid = [img for img in images if img]
    if not valid:
        return []
    owner = user_id or "guest"
    results = await asyncio.gather(
        *(asyncio.to_thread(upload_base64_image, img, owner, prefix=prefix) for img in valid)
    )
    return [url for url in results if url]


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
@app.get("/health")
async def health():
    checks: dict = {"status": "ok"}
    # Supabase reachability check
    try:
        from services.supabase_client import get_supabase
        sb = get_supabase()
        checks["supabase"] = "ok" if sb else "not_configured"
    except Exception as e:
        checks["supabase"] = f"error: {e}"
    return checks


@app.get("/cases")
async def list_cases(request: Request):
    user = _require_auth(request)
    user_id = user.get("sub")
    cases = [c for c in _list_cases() if c.get("user_id") == user_id]
    cases.sort(key=lambda c: c.get("server_timestamp", ""), reverse=True)
    return {"cases": [_summarize_case(c) for c in cases]}


@app.get("/cases/{case_id}")
async def get_case(case_id: str, request: Request, token: Optional[str] = None):
    case = _read_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    # Allow landlord access via valid share_token (redacted projection)
    if token and case.get("share_token") and token == case.get("share_token"):
        return {k: v for k, v in case.items() if k not in ("user_id", "share_token")}

    user = _require_auth(request)
    user_id = user.get("sub")
    owner = case.get("user_id")
    if owner != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    return case


class CaseUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=120)
    property_location: Optional[str] = Field(None, max_length=300)
    google_maps_url: Optional[str] = Field(None, max_length=500)


@app.patch("/cases/{case_id}")
async def update_case(case_id: str, body: CaseUpdateRequest, request: Request):
    user = _require_auth(request)
    user_id = user.get("sub")
    case = _read_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    owner = case.get("user_id")
    if owner != user_id:
        raise HTTPException(status_code=403, detail="Access denied")

    if body.title is not None:
        case["title"] = body.title.strip()
    if body.property_location is not None:
        case["property_location"] = body.property_location.strip()
    if body.google_maps_url is not None:
        case["google_maps_url"] = body.google_maps_url.strip()

    _write_case(case_id, case)
    return {
        "case_id": case_id,
        "title": case.get("title"),
        "property_location": case.get("property_location"),
        "google_maps_url": case.get("google_maps_url"),
    }


@app.delete("/cases/{case_id}")
async def delete_case(case_id: str, request: Request):
    user = _require_auth(request)
    user_id = user.get("sub")
    case = _read_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    owner = case.get("user_id")
    if owner is not None and owner != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    _IN_MEMORY_CASES.pop(case_id, None)
    delete_case_db(case_id)
    return {"deleted": True, "case_id": case_id}


@app.delete("/account")
async def delete_account(request: Request):
    user = _require_auth(request)
    user_id = user.get("sub")
    if not user_id or user_id == "dev":
        raise HTTPException(status_code=400, detail="Cannot delete dev account")
    to_remove = [cid for cid, c in _IN_MEMORY_CASES.items() if c.get("user_id") == user_id]
    for cid in to_remove:
        _IN_MEMORY_CASES.pop(cid, None)
    deleted = delete_user_account_db(user_id)
    return {"deleted": deleted, "user_id": user_id}


class AckRequest(BaseModel):
    landlord_note: Optional[str] = None


@app.post("/cases/{case_id}/ack")
async def acknowledge_case(
    case_id: str,
    request: Request,
    body: Optional[AckRequest] = None,
    token: Optional[str] = None,
):
    case = _read_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    is_shared = bool(token and case.get("share_token") and token == case.get("share_token"))
    if not is_shared:
        user = _require_auth(request)
        user_id = user.get("sub")
        owner = case.get("user_id")
        if owner != user_id:
            raise HTTPException(status_code=403, detail="Access denied")
    acknowledged_at = datetime.now(timezone.utc).isoformat()
    case["acknowledged"] = True
    case["acknowledged_at"] = acknowledged_at
    if body and body.landlord_note and body.landlord_note.strip():
        case["landlord_note"] = body.landlord_note.strip()
        case["landlord_note_at"] = acknowledged_at
    _write_case(case_id, case)
    return {
        "case_id": case_id,
        "acknowledged": True,
        "acknowledged_at": acknowledged_at,
        "landlord_note": case.get("landlord_note"),
    }


# ---------------------------------------------------------------------------
# /agreement — now protected with rate limiting (Turnstile optional for sync)
# ---------------------------------------------------------------------------
@app.post("/agreement")
async def agreement(req: AgreementRequest, request: Request):
    client_ip = _get_client_ip(request)
    # Rate limit guard (Turnstile optional on sync endpoint — stream is preferred)
    _check_rate_limit(client_ip, limit=_AGREEMENT_FREE_RPM)
    if not (req.agreement_text and req.agreement_text.strip()) and not req.image_base64:
        raise HTTPException(status_code=400, detail="Provide agreement_text or image_base64")

    logger.debug(
        "[/agreement] text_len=%d, has_image=%s, image_len=%d",
        len(req.agreement_text or ""), bool(req.image_base64), len(req.image_base64 or "")
    )

    source_material = {"agreement_text": req.agreement_text or ""}
    # Run in thread so event loop stays free during the blocking sync agent call
    async with _AGENT_SEMAPHORE:
        checked = await asyncio.to_thread(
            _run_pipeline_sync,
            "/agreement",
            lambda: run_agreement_agent(req.agreement_text, req.image_base64),
            source_material,
        )

    user = _optional_auth(request)
    uid = user.get("sub") if user else None
    image_urls = await _upload_case_images(
        [req.image_base64] if req.image_base64 else [], uid, "agreements"
    )
    case_id = str(uuid.uuid4())
    _write_case(case_id, {
        "user_id": uid,
        "endpoint": "/agreement",
        "image_urls": image_urls,
        "request": _safe_request_dump(req.model_dump()),
        "result": checked,
    })

    return {"case_id": case_id, "result": checked}


@app.post("/inspect")
async def inspect(req: InspectRequest, request: Request):
    user = _require_auth(request)
    _check_rate_limit(_get_client_ip(request))

    logger.debug("[/inspect] room=%r, frames=%d, narration_len=%d",
                 req.room, len(req.frames), len(req.narration or ""))

    source_material = {"frames": req.frames, "narration": req.narration or ""}
    async with _AGENT_SEMAPHORE:
        checked = await asyncio.to_thread(
            _run_pipeline_sync,
            "/inspect",
            lambda: run_inspector_agent(req.room, req.frames, req.narration),
            source_material,
        )

    image_urls = await _upload_case_images(
        req.frames, user.get("sub"), "inspections"
    )
    case_id = str(uuid.uuid4())
    _write_case(case_id, {
        "user_id": user.get("sub"),
        "endpoint": "/inspect",
        "image_urls": image_urls,
        "request": _safe_request_dump(req.model_dump()),
        "result": checked,
    })

    return {"case_id": case_id, "result": checked}


@app.post("/moveout")
async def moveout(req: MoveOutRequest, request: Request):
    user = _require_auth(request)
    _check_rate_limit(_get_client_ip(request))
    logger.debug("[/moveout] comparing move_in_record and move_out_record")

    source_material = {
        "move_in_record": req.move_in_record,
        "move_out_record": req.move_out_record,
    }
    async with _AGENT_SEMAPHORE:
        checked = await asyncio.to_thread(
            _run_pipeline_sync,
            "/moveout",
            lambda: run_advocate_agent(req.move_in_record, req.move_out_record),
            source_material,
        )

    case_id = str(uuid.uuid4())
    _write_case(case_id, {
        "user_id": user.get("sub"),
        "endpoint": "/moveout",
        "request": req.model_dump(),
        "result": checked,
    })

    return {"case_id": case_id, "result": checked}


# ---------------------------------------------------------------------------
# SSE Streaming + Disconnect Cancellation + Concurrency Queue
# ---------------------------------------------------------------------------
_MAX_CONCURRENT = int(os.getenv("MAX_CONCURRENT_AGENTS", "3"))
_AGENT_SEMAPHORE = asyncio.Semaphore(_MAX_CONCURRENT)


def _sse_event(event: str, data: Any) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


async def _watch_disconnect(request: Request, task: asyncio.Task) -> None:
    """Poll for client disconnect and cancel the running agent task immediately."""
    try:
        while not task.done():
            if await request.is_disconnected():
                logger.info("[SSE] Client disconnected — cancelling active task.")
                task.cancel()
                return
            await asyncio.sleep(0.25)
    except asyncio.CancelledError:
        pass


def _stream_pipeline(
    request: Request,
    endpoint: str,
    agent_coro_fn,
    source_material: dict,
    request_dump: dict,
    user_id: Optional[str] = None,
    images_to_upload: Optional[list[str]] = None,
    image_prefix: str = "uploads",
):
    async def event_generator():
        t0 = time.perf_counter()
        yield _sse_event("stage", {"stage": "queued", "message": "Waiting for available slot…"})

        acquired = False
        try:
            while not acquired:
                if await request.is_disconnected():
                    logger.info("[SSE] %s client disconnected while queued.", endpoint)
                    return
                try:
                    await asyncio.wait_for(_AGENT_SEMAPHORE.acquire(), timeout=0.25)
                    acquired = True
                except asyncio.TimeoutError:
                    continue

            yield _sse_event("stage", {"stage": "analyzing", "message": "Analyzing with AI…"})

            task = asyncio.create_task(agent_coro_fn())
            watcher = asyncio.create_task(_watch_disconnect(request, task))
            try:
                agent_output = await task
            finally:
                watcher.cancel()

            if await request.is_disconnected():
                return

            yield _sse_event("stage", {"stage": "checking", "message": "Verifying results…"})
            checked = await asyncio.to_thread(run_checker, agent_output, source_material)

            image_urls = await _upload_case_images(
                images_to_upload or [], user_id, image_prefix
            )
            case_id = str(uuid.uuid4())
            _write_case(
                case_id,
                {
                    "user_id": user_id,
                    "endpoint": endpoint,
                    "image_urls": image_urls,
                    "request": request_dump,
                    "result": checked,
                },
            )
            logger.info(
                "[SSE] %s completed in %.2fs (case_id=%s)",
                endpoint,
                time.perf_counter() - t0,
                case_id,
            )
            yield _sse_event("result", {"case_id": case_id, "result": checked})
            yield _sse_event("done", {})
        except asyncio.CancelledError:
            logger.info("[SSE] %s task cancelled cleanly after %.2fs.", endpoint, time.perf_counter() - t0)
            yield _sse_event("cancelled", {"message": "Request cancelled."})
        except InvalidImageError as exc:
            logger.warning("[SSE] %s invalid image rejected: %s", endpoint, exc)
            yield _sse_event("error", {"message": str(exc)})
        except Exception as exc:
            logger.exception("[SSE] %s failed: %s", endpoint, exc)
            msg = str(exc)
            if isinstance(exc, HTTPException):
                detail = exc.detail
            elif isinstance(exc, TimeoutError):
                detail = msg or "AI request timed out. Please try again."
            elif any(tok in msg.upper() for tok in ("503", "UNAVAILABLE", "429", "RESOURCE_EXHAUSTED", "TEMPORARILY UNAVAILABLE")):
                detail = "AI service is temporarily busy. Please try again in a moment."
            else:
                detail = "Analysis failed due to an internal error."
            yield _sse_event("error", {"message": detail})
        finally:
            if acquired:
                _AGENT_SEMAPHORE.release()

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/agreement/stream")
async def agreement_stream(req: AgreementRequest, request: Request):
    client_ip = _get_client_ip(request)
    await _verify_turnstile(req.cf_turnstile_token, client_ip)
    _check_rate_limit(client_ip, limit=_AGREEMENT_FREE_RPM)
    if not (req.agreement_text and req.agreement_text.strip()) and not req.image_base64:
        raise HTTPException(status_code=400, detail="Provide agreement_text or image_base64")

    user = _optional_auth(request)
    source_material = {"agreement_text": req.agreement_text or ""}
    return _stream_pipeline(
        request,
        "/agreement",
        lambda: run_agreement_agent_async(req.agreement_text, req.image_base64),
        source_material,
        _safe_request_dump(req.model_dump()),
        user_id=user.get("sub") if user else None,
        images_to_upload=[req.image_base64] if req.image_base64 else [],
        image_prefix="agreements",
    )


@app.post("/inspect/stream")
async def inspect_stream(req: InspectRequest, request: Request):
    user = _require_auth(request)
    await _guard_ai_request(request)

    source_material = {"frames": req.frames, "narration": req.narration or ""}
    return _stream_pipeline(
        request,
        "/inspect",
        lambda: asyncio.to_thread(run_inspector_agent, req.room, req.frames, req.narration),
        source_material,
        _safe_request_dump(req.model_dump()),
        user_id=user.get("sub"),
        images_to_upload=req.frames,
        image_prefix="inspections",
    )


@app.post("/moveout/stream")
async def moveout_stream(req: MoveOutRequest, request: Request):
    user = _require_auth(request)
    await _guard_ai_request(request)
    source_material = {
        "move_in_record": req.move_in_record,
        "move_out_record": req.move_out_record,
    }
    return _stream_pipeline(
        request,
        "/moveout",
        lambda: asyncio.to_thread(run_advocate_agent, req.move_in_record, req.move_out_record),
        source_material,
        req.model_dump(),
        user_id=user.get("sub"),
    )
