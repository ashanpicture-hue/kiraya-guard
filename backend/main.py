import asyncio
import base64
import json
import os
import time
import logging
import urllib.request
import urllib.parse
import uuid
from collections import defaultdict, deque
from datetime import datetime
from typing import Optional, Dict, Any

from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from dotenv import load_dotenv

from agents.agreement_agent import run_agreement_agent, run_agreement_agent_async
from agents.inspector_agent import run_inspector_agent
from agents.advocate_agent import run_advocate_agent
from agents.checker_agent import run_checker

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Kiraya Guard Backend")

_CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# In-memory case store (can be swapped for Supabase/Postgres)
# ---------------------------------------------------------------------------
_IN_MEMORY_CASES: Dict[str, Dict[str, Any]] = {}


def _write_case(case_id: str, data: Dict[str, Any]) -> None:
    data["case_id"] = case_id
    data["server_timestamp"] = datetime.utcnow().isoformat()
    _IN_MEMORY_CASES[case_id] = data


def _read_case(case_id: str) -> Optional[Dict[str, Any]]:
    return _IN_MEMORY_CASES.get(case_id)


def _list_cases() -> list[Dict[str, Any]]:
    return [
        {"case_id": cid, **payload}
        for cid, payload in _IN_MEMORY_CASES.items()
    ]


def _summarize_case(case: Dict[str, Any]) -> Dict[str, Any]:
    endpoint = case.get("endpoint", "")
    req = case.get("request") or {}
    if endpoint == "/inspect":
        title = f"Inspection: {req.get('room') or 'Room'}"
    elif endpoint == "/agreement":
        title = "Tenancy Agreement"
    elif endpoint == "/moveout":
        title = "Move-out Comparison"
    else:
        title = case.get("case_id", "Case")
    return {
        "id": case.get("case_id"),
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
    agreement_text: Optional[str] = None
    image_base64: Optional[str] = None
    cf_turnstile_token: Optional[str] = None  # Required when TURNSTILE_SECRET_KEY is set


class InspectRequest(BaseModel):
    room: str
    frames: list[str]  # base64 JPEG frames
    narration: Optional[str] = None


class MoveOutRequest(BaseModel):
    move_in_record: dict
    move_out_record: dict


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
# ---------------------------------------------------------------------------
# Server-side Rate Limiter (Gemini Free Tier: 15 RPM / 1500 RPD) & Turnstile
# ---------------------------------------------------------------------------
_RPM_LIMIT = int(os.getenv("RATE_LIMIT_RPM", "12"))  # per-IP requests/min
_AGREEMENT_FREE_RPM = int(os.getenv("AGREEMENT_FREE_RPM", "5"))  # stricter limit for unauthenticated /agreement
_GLOBAL_RPM_LIMIT = int(os.getenv("GLOBAL_RATE_LIMIT_RPM", "15"))  # Gemini free tier RPM
_IP_WINDOWS: Dict[str, deque] = defaultdict(deque)
_GLOBAL_WINDOW: deque = deque()
_TURNSTILE_SECRET = os.getenv("TURNSTILE_SECRET_KEY", "")

# ---------------------------------------------------------------------------
# Supabase JWT verification (server-as-truth)
# Uses the Supabase JWT secret to verify tokens without an extra library.
# Falls back to permissive if SUPABASE_JWT_SECRET is not set (dev only).
# ---------------------------------------------------------------------------
_SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "")


def _verify_bearer(credentials: Optional[str]) -> dict:
    """Verify a Supabase JWT token and return its payload.

    Raises HTTPException 401 if invalid / missing.
    In local dev (SUPABASE_JWT_SECRET not set) this check is skipped and
    a stub payload is returned so engineers can test without auth.
    """
    if not _SUPABASE_JWT_SECRET:
        logger.warning("[AUTH] SUPABASE_JWT_SECRET not set — skipping JWT check (dev mode)")
        return {"sub": "dev", "role": "authenticated"}

    if not credentials:
        raise HTTPException(status_code=401, detail="Authentication required. Please sign in.")

    # Minimal HS256 JWT verification using stdlib only (no python-jose needed).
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
        if header.get("alg") not in ("HS256",):
            raise ValueError(f"unsupported alg: {header.get('alg')}")

        signing_input = f"{header_raw}.{payload_raw}".encode()
        expected_sig = hmac.new(
            _SUPABASE_JWT_SECRET.encode(), signing_input, hashlib.sha256
        ).digest()
        actual_sig = _b64url_decode(sig_raw)
        if not hmac.compare_digest(expected_sig, actual_sig):
            raise ValueError("signature mismatch")

        payload = json.loads(_b64url_decode(payload_raw))

        # Expiry check
        exp = payload.get("exp")
        if exp and time.time() > exp:
            raise ValueError("token expired")

        return payload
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
    """Dependency — call this in guarded endpoints."""
    token = _extract_bearer(request)
    return _verify_bearer(token)


def _check_rate_limit(client_ip: str, limit: int = _RPM_LIMIT) -> None:
    now = time.time()
    cutoff = now - 60.0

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
    if len(win) >= limit:
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Please wait a minute before trying again.",
            headers={"Retry-After": "60"},
        )

    _GLOBAL_WINDOW.append(now)
    win.append(now)


def _verify_turnstile(token: Optional[str], remote_ip: str) -> None:
    """Verify Cloudflare Turnstile token server-side when TURNSTILE_SECRET_KEY is configured."""
    if not _TURNSTILE_SECRET:
        return  # Skip in local dev when secret is not set
    if not token:
        raise HTTPException(status_code=403, detail="Turnstile verification required.")

    data = urllib.parse.urlencode(
        {
            "secret": _TURNSTILE_SECRET,
            "response": token,
            "remoteip": remote_ip,
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        data=data,
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            result = json.loads(resp.read().decode("utf-8"))
            if not result.get("success"):
                raise HTTPException(status_code=403, detail="Turnstile verification failed.")
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning("Turnstile verification error: %s", exc)
        raise HTTPException(status_code=503, detail="Turnstile verification unavailable.")


def _guard_ai_request(
    request: Request,
    turnstile_token: Optional[str] = None,
    rpm_limit: int = _RPM_LIMIT,
) -> None:
    client_ip = request.client.host if request.client else "unknown"
    _verify_turnstile(turnstile_token, client_ip)
    _check_rate_limit(client_ip, limit=rpm_limit)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/cases")
async def list_cases(request: Request):
    user = _require_auth(request)
    user_id = user.get("sub")
    cases = [c for c in _list_cases() if c.get("user_id") == user_id]
    cases.sort(key=lambda c: c.get("server_timestamp", ""), reverse=True)
    return {"cases": [_summarize_case(c) for c in cases]}


@app.get("/cases/{case_id}")
async def get_case(case_id: str, request: Request):
    user = _require_auth(request)
    user_id = user.get("sub")
    case = _read_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if case.get("user_id") != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    return case


class AckRequest(BaseModel):
    landlord_note: Optional[str] = None


@app.post("/cases/{case_id}/ack")
async def acknowledge_case(case_id: str, request: Request, body: Optional[AckRequest] = None):
    user = _require_auth(request)
    user_id = user.get("sub")
    case = _read_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if case.get("user_id") != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    acknowledged_at = datetime.utcnow().isoformat()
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


# [DEBUG] START - Remove this helper and debug logs before production
def _run_pipeline_with_debug(endpoint: str, agent_fn, source_material: dict):
    t0 = time.perf_counter()
    logger.info(f"[DEBUG] {endpoint} -> Starting agent...")
    try:
        agent_output = agent_fn()
        t_agent = time.perf_counter() - t0
        logger.info(f"[DEBUG] {endpoint} -> Agent finished in {t_agent:.2f}s")
    except Exception as exc:
        elapsed = time.perf_counter() - t0
        logger.exception(f"[DEBUG] {endpoint} -> Agent FAILED after {elapsed:.2f}s: {exc}")
        msg = str(exc)
        status = 503 if ("503" in msg or "UNAVAILABLE" in msg or "429" in msg) else 500
        raise HTTPException(status_code=status, detail=f"{endpoint} agent error: {exc}")

    t1 = time.perf_counter()
    logger.info(f"[DEBUG] {endpoint} -> Starting checker...")
    try:
        checked = run_checker(agent_output, source_material)
        t_checker = time.perf_counter() - t1
        logger.info(
            f"[DEBUG] {endpoint} -> Checker finished in {t_checker:.2f}s "
            f"(approved={checked.get('approved')}, total={time.perf_counter() - t0:.2f}s)"
        )
        return checked
    except Exception as exc:
        elapsed = time.perf_counter() - t1
        logger.exception(f"[DEBUG] {endpoint} -> Checker FAILED after {elapsed:.2f}s: {exc}")
        raise HTTPException(status_code=500, detail=f"{endpoint} checker error: {exc}")
# [DEBUG] END


@app.post("/agreement")
async def agreement(req: AgreementRequest):
    if not (req.agreement_text and req.agreement_text.strip()) and not req.image_base64:
        raise HTTPException(status_code=400, detail="Provide agreement_text or image_base64")

    # [DEBUG] START
    logger.info(
        f"[DEBUG] /agreement <- text_len={len(req.agreement_text or '')}, "
        f"has_image={bool(req.image_base64)}, image_len={len(req.image_base64 or '')}"
    )
    # [DEBUG] END

    source_material = {"agreement_text": req.agreement_text or ""}
    checked = _run_pipeline_with_debug(
        "/agreement",
        lambda: run_agreement_agent(req.agreement_text, req.image_base64),
        source_material,
    )

    case_id = str(uuid.uuid4())
    _write_case(case_id, {"endpoint": "/agreement", "request": req.model_dump(), "result": checked})

    return {"case_id": case_id, "result": checked}


@app.post("/inspect")
async def inspect(req: InspectRequest, request: Request):
    user = _require_auth(request)
    if not req.frames:
        raise HTTPException(status_code=400, detail="At least one frame is required")

    # [DEBUG] START
    logger.info(
        f"[DEBUG] /inspect <- room={req.room!r}, frames={len(req.frames)}, "
        f"narration_len={len(req.narration or '')}"
    )
    # [DEBUG] END

    source_material = {"frames": req.frames, "narration": req.narration or ""}
    checked = _run_pipeline_with_debug(
        "/inspect",
        lambda: run_inspector_agent(req.room, req.frames, req.narration),
        source_material,
    )

    case_id = str(uuid.uuid4())
    _write_case(case_id, {"user_id": user.get("sub"), "endpoint": "/inspect", "request": req.model_dump(), "result": checked})

    return {"case_id": case_id, "result": checked}


@app.post("/moveout")
async def moveout(req: MoveOutRequest, request: Request):
    user = _require_auth(request)
    # [DEBUG] START
    logger.info("[DEBUG] /moveout <- comparing move_in_record and move_out_record")
    # [DEBUG] END

    source_material = {
        "move_in_record": req.move_in_record,
        "move_out_record": req.move_out_record,
    }
    checked = _run_pipeline_with_debug(
        "/moveout",
        lambda: run_advocate_agent(req.move_in_record, req.move_out_record),
        source_material,
    )

    case_id = str(uuid.uuid4())
    _write_case(case_id, {"user_id": user.get("sub"), "endpoint": "/moveout", "request": req.model_dump(), "result": checked})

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
):
    async def event_generator():
        t0 = time.perf_counter()
        yield _sse_event("stage", {"stage": "queued", "message": "Waiting for available slot…"})

        # Wait for semaphore, aborting if client disconnects while queued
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

            case_id = str(uuid.uuid4())
            _write_case(
                case_id,
                {"endpoint": endpoint, "request": request_dump, "result": checked},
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
        except Exception as exc:
            logger.exception("[SSE] %s failed: %s", endpoint, exc)
            yield _sse_event("error", {"message": str(exc)})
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
    client_ip = request.client.host if request.client else "unknown"
    _verify_turnstile(req.cf_turnstile_token, client_ip)
    _check_rate_limit(client_ip, limit=_AGREEMENT_FREE_RPM)
    if not (req.agreement_text and req.agreement_text.strip()) and not req.image_base64:
        raise HTTPException(status_code=400, detail="Provide agreement_text or image_base64")

    source_material = {"agreement_text": req.agreement_text or ""}
    return _stream_pipeline(
        request,
        "/agreement",
        lambda: run_agreement_agent_async(req.agreement_text, req.image_base64),
        source_material,
        req.model_dump(),
    )


@app.post("/inspect/stream")
async def inspect_stream(req: InspectRequest, request: Request):
    _require_auth(request)
    _guard_ai_request(request)
    if not req.frames:
        raise HTTPException(status_code=400, detail="At least one frame is required")

    source_material = {"frames": req.frames, "narration": req.narration or ""}
    return _stream_pipeline(
        request,
        "/inspect",
        lambda: asyncio.to_thread(run_inspector_agent, req.room, req.frames, req.narration),
        source_material,
        req.model_dump(),
    )


@app.post("/moveout/stream")
async def moveout_stream(req: MoveOutRequest, request: Request):
    _require_auth(request)
    _guard_ai_request(request)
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
    )
