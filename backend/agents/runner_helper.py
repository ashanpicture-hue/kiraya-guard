"""Shared helper to run an ADK LlmAgent synchronously and return structured output."""

from __future__ import annotations

import asyncio
import json
import logging
import os
import threading
import time
import uuid
from typing import Any

from google.adk.agents import LlmAgent
from google.adk.models import Gemini
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types

logger = logging.getLogger(__name__)


class InvalidImageError(ValueError):
    """Raised when uploaded image(s) do not match the expected domain/niche."""

_service = InMemorySessionService()
_RUNNERS: dict[str, Runner] = {}
_circuit_lock = threading.Lock()


def _parse_csv_env(name: str) -> list[str]:
    raw = os.getenv(name, "")
    return [item.strip() for item in raw.split(",") if item.strip()]


def _get_api_keys() -> list[str | None]:
    """Return ordered, deduplicated Gemini API keys from env, or [None] for default."""
    candidates: list[str] = []
    for var in ("GOOGLE_API_KEY", "GEMINI_API_KEY"):
        val = os.getenv(var, "").strip()
        if val:
            candidates.append(val)
    for var in ("GEMINI_FALLBACK_KEYS", "GOOGLE_API_KEYS", "GEMINI_API_KEYS"):
        candidates.extend(_parse_csv_env(var))

    seen: set[str] = set()
    unique: list[str | None] = []
    for key in candidates:
        if key not in seen:
            seen.add(key)
            unique.append(key)
    return unique or [None]


def _get_models(primary_model: str) -> list[str]:
    """Return ordered, deduplicated model names: primary first, then GEMINI_FALLBACK_MODELS."""
    candidates = [primary_model] + _parse_csv_env("GEMINI_FALLBACK_MODELS")
    seen: set[str] = set()
    unique: list[str] = []
    for m in candidates:
        if m and m not in seen:
            seen.add(m)
            unique.append(m)
    return unique


def _extract_model_name(agent: LlmAgent) -> str:
    model = agent.model
    if isinstance(model, str):
        return model
    return getattr(model, "model", None) or os.getenv("GEMINI_MODEL", "gemini-2.5-flash")


def _build_variant_agent(
    agent: LlmAgent,
    output_key: str,
    model_name: str,
    api_key: str | None,
) -> LlmAgent:
    """Create a shallow copy of ``agent`` bound to a specific model and API key."""
    gemini = (
        Gemini(model=model_name, client_kwargs={"api_key": api_key})
        if api_key
        else Gemini(model=model_name)
    )
    return agent.model_copy(update={"model": gemini, "output_key": output_key})


def _get_runner(
    agent: LlmAgent,
    app_name: str = "kiraya_guard",
    variant_tag: str = "default",
) -> Runner:
    key = f"{app_name}:{agent.name}:{variant_tag}"
    if key not in _RUNNERS:
        _RUNNERS[key] = Runner(
            app_name=app_name,
            agent=agent,
            session_service=_service,
        )
    return _RUNNERS[key]


def _classify_failover_error(exc: Exception) -> tuple[bool, bool]:
    """Return (should_failover, prefer_switch_model) for an agent error."""
    if isinstance(exc, (TimeoutError, asyncio.TimeoutError)):
        return True, True
    msg = str(exc).upper()
    if any(tok in msg for tok in ("503", "UNAVAILABLE", "404", "NOT_FOUND", "500", "INTERNAL", "502", "504", "DEADLINE_EXCEEDED")):
        return True, True
    if any(tok in msg for tok in ("429", "RESOURCE_EXHAUSTED", "401", "403", "PERMISSION_DENIED", "API_KEY_INVALID", "UNAUTHENTICATED")):
        return True, False
    return False, False


class _FailoverPlanner:
    """Tracks (model, key_index) attempts and picks the next best fallback target."""

    def __init__(self, models: list[str], keys: list[str | None]) -> None:
        self.models = models
        self.keys = keys
        self.targets: list[tuple[str, int]] = [
            (m, ki) for m in models for ki in range(len(keys))
        ]
        self.tried: set[tuple[str, int]] = set()
        self.current: tuple[str, int] | None = self.targets[0] if self.targets else None

    @property
    def is_single_target(self) -> bool:
        return len(self.targets) <= 1

    def next_target(self, prefer_switch_model: bool) -> tuple[str, int] | None:
        if self.current is None:
            return None
        cur_m, cur_k = self.current
        self.tried.add(self.current)
        remaining = [t for t in self.targets if t not in self.tried]
        if not remaining:
            return None

        if prefer_switch_model:
            # Prefer a different model on the same key first, then any other model.
            for m, k in remaining:
                if m != cur_m and k == cur_k:
                    self.current = (m, k)
                    return self.current
            for m, k in remaining:
                if m != cur_m:
                    self.current = (m, k)
                    return self.current
        else:
            # Prefer a different key on the same model first, then any other key.
            for m, k in remaining:
                if k != cur_k and m == cur_m:
                    self.current = (m, k)
                    return self.current
            for m, k in remaining:
                if k != cur_k:
                    self.current = (m, k)
                    return self.current

        self.current = remaining[0]
        return self.current


def _build_content(prompt: str, images: list[tuple[bytes, str]] | None) -> types.Content:
    parts: list[types.Part] = [types.Part(text=prompt)]
    if images:
        for data, mime_type in images:
            parts.append(
                types.Part(inline_data=types.Blob(data=data, mime_type=mime_type))
            )
    return types.Content(role="user", parts=parts)


def _parse_final_text(final_text: str | None) -> Any:
    if final_text:
        try:
            return json.loads(final_text)
        except json.JSONDecodeError:
            logger.warning("Final response was not valid JSON: %r", final_text[:200])
            return {"raw_text": final_text}
    return {}


# ---------------------------------------------------------------------------
# Circuit Breaker & Token Tracking
# ---------------------------------------------------------------------------
_CONSECUTIVE_ERRORS = 0
_CIRCUIT_OPEN_UNTIL = 0.0
_CIRCUIT_THRESHOLD = 3
_CIRCUIT_COOLDOWN_SEC = 30.0
_TOTAL_EST_TOKENS = 0


def _check_circuit() -> None:
    with _circuit_lock:
        if time.time() < _CIRCUIT_OPEN_UNTIL:
            raise RuntimeError("AI temporarily unavailable. Please try again in a moment.")


def _record_success() -> None:
    global _CONSECUTIVE_ERRORS
    with _circuit_lock:
        _CONSECUTIVE_ERRORS = 0


def _record_failure() -> None:
    global _CONSECUTIVE_ERRORS, _CIRCUIT_OPEN_UNTIL
    with _circuit_lock:
        _CONSECUTIVE_ERRORS += 1
        if _CONSECUTIVE_ERRORS >= _CIRCUIT_THRESHOLD:
            _CIRCUIT_OPEN_UNTIL = time.time() + _CIRCUIT_COOLDOWN_SEC
            logger.error("Circuit breaker OPEN for %.0fs after %d consecutive errors.", _CIRCUIT_COOLDOWN_SEC, _CONSECUTIVE_ERRORS)


def _log_tokens(output_key: str, prompt: str, images: list[tuple[bytes, str]] | None, output_text: str | None) -> None:
    global _TOTAL_EST_TOKENS
    in_tok = max(1, len(prompt) // 4) + (len(images) * 258 if images else 0)
    out_tok = max(1, len(output_text or "") // 4)
    _TOTAL_EST_TOKENS += in_tok + out_tok
    logger.info(
        "[TOKENS] %s: est_in=%d, est_out=%d, session_total=%d",
        output_key,
        in_tok,
        out_tok,
        _TOTAL_EST_TOKENS,
    )


def run_agent(
    agent: LlmAgent,
    prompt: str,
    output_key: str,
    images: list[tuple[bytes, str]] | None = None,
) -> Any:
    """Run an LlmAgent once and return the parsed structured output.

    Automatically fails over across configured ``GEMINI_FALLBACK_MODELS`` and
    ``GEMINI_FALLBACK_KEYS`` on transient/model/key errors.
    """
    _check_circuit()
    app_name = "kiraya_guard"
    user_id = "smoke_user"
    new_message = _build_content(prompt, images)

    planner = _FailoverPlanner(_get_models(_extract_model_name(agent)), _get_api_keys())
    single_target_retries = 0

    while planner.current is not None:
        model_name, key_idx = planner.current
        api_key = planner.keys[key_idx]
        variant = _build_variant_agent(agent, output_key, model_name, api_key)
        runner = _get_runner(variant, app_name=app_name, variant_tag=f"{model_name}:k{key_idx}")
        session_id = f"{output_key}_{uuid.uuid4().hex}"
        _service.create_session_sync(app_name=app_name, user_id=user_id, session_id=session_id)

        final_text = None
        try:
            for event in runner.run(
                user_id=user_id,
                session_id=session_id,
                new_message=new_message,
            ):
                if event.is_final_response() and event.content and event.content.parts:
                    for part in event.content.parts:
                        if part.text:
                            final_text = part.text

            _record_success()
            _log_tokens(output_key, prompt, images, final_text)
            session = _service.get_session_sync(
                app_name=app_name, user_id=user_id, session_id=session_id
            )
            if session and session.state and output_key in session.state:
                return session.state[output_key]
            return _parse_final_text(final_text)
        except Exception as exc:  # pragma: no cover – surface runtime errors
            should_failover, prefer_switch_model = _classify_failover_error(exc)
            if should_failover:
                nxt = planner.next_target(prefer_switch_model)
                if nxt is not None:
                    logger.warning(
                        "Model/key failover for %s after %s (key #%d) error (%s) -> switching to %s (key #%d)",
                        output_key, model_name, key_idx, str(exc)[:120], nxt[0], nxt[1],
                    )
                    continue
                if planner.is_single_target and single_target_retries < 2:
                    single_target_retries += 1
                    delay = 1.5 * (2 ** (single_target_retries - 1))
                    logger.warning(
                        "Transient error on %s (%s). Retrying in %.1fs...",
                        model_name, str(exc)[:120], delay,
                    )
                    time.sleep(delay)
                    continue
            _record_failure()
            logger.exception("Agent run failed: %s", exc)
            raise
        finally:
            try:
                _service.delete_session_sync(
                    app_name=app_name, user_id=user_id, session_id=session_id
                )
            except Exception:
                pass

    return {}


async def run_agent_async(
    agent: LlmAgent,
    prompt: str,
    output_key: str,
    images: list[tuple[bytes, str]] | None = None,
) -> Any:
    """Async version of run_agent with circuit breaker, token logging, and key/model failover."""
    _check_circuit()
    app_name = "kiraya_guard"
    user_id = "smoke_user"
    new_message = _build_content(prompt, images)
    timeout_sec = float(os.getenv("AGENT_TIMEOUT_SEC", "45"))

    planner = _FailoverPlanner(_get_models(_extract_model_name(agent)), _get_api_keys())
    single_target_retries = 0

    while planner.current is not None:
        model_name, key_idx = planner.current
        api_key = planner.keys[key_idx]
        variant = _build_variant_agent(agent, output_key, model_name, api_key)
        runner = _get_runner(variant, app_name=app_name, variant_tag=f"{model_name}:k{key_idx}")
        session_id = f"{output_key}_{uuid.uuid4().hex}"
        await _service.create_session(app_name=app_name, user_id=user_id, session_id=session_id)

        async def _consume_events() -> str | None:
            text_out = None
            async for event in runner.run_async(
                user_id=user_id,
                session_id=session_id,
                new_message=new_message,
            ):
                if event.is_final_response() and event.content and event.content.parts:
                    for part in event.content.parts:
                        if part.text:
                            text_out = part.text
            return text_out

        final_text = None
        try:
            final_text = await asyncio.wait_for(_consume_events(), timeout=timeout_sec)
            _record_success()
            _log_tokens(output_key, prompt, images, final_text)
            session = await _service.get_session(
                app_name=app_name, user_id=user_id, session_id=session_id
            )
            if session and session.state and output_key in session.state:
                return session.state[output_key]
            return _parse_final_text(final_text)
        except asyncio.CancelledError:
            logger.info("Agent run %s cancelled (client disconnected).", session_id)
            raise
        except Exception as exc:  # pragma: no cover
            is_timeout = isinstance(exc, asyncio.TimeoutError)
            should_failover, prefer_switch_model = _classify_failover_error(exc)
            if should_failover:
                nxt = planner.next_target(prefer_switch_model)
                if nxt is not None:
                    logger.warning(
                        "Async failover for %s after %s (key #%d) %s -> switching to %s (key #%d)",
                        output_key,
                        model_name,
                        key_idx,
                        f"timeout after {timeout_sec:.0f}s" if is_timeout else f"error ({str(exc)[:120]})",
                        nxt[0],
                        nxt[1],
                    )
                    continue
                if planner.is_single_target and single_target_retries < 1:
                    single_target_retries += 1
                    if not is_timeout:
                        delay = 1.5 * (2 ** (single_target_retries - 1))
                        logger.warning(
                            "Transient error on %s (%s). Retrying in %.1fs...",
                            model_name, str(exc)[:120], delay,
                        )
                        await asyncio.sleep(delay)
                    else:
                        logger.warning(
                            "Agent run %s timed out after %.0fs. Retrying once...",
                            session_id, timeout_sec,
                        )
                    continue
            _record_failure()
            if is_timeout:
                raise TimeoutError(f"AI request timed out after {int(timeout_sec)}s. Please try again.")
            logger.exception("Async agent run failed: %s", exc)
            raise
        finally:
            try:
                await _service.delete_session(
                    app_name=app_name, user_id=user_id, session_id=session_id
                )
            except Exception:
                pass

    return {}
