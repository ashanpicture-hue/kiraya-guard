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
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types

logger = logging.getLogger(__name__)


class InvalidImageError(ValueError):
    """Raised when uploaded image(s) do not match the expected domain/niche."""

_service = InMemorySessionService()
_RUNNERS: dict[str, Runner] = {}
_circuit_lock = threading.Lock()


def _get_runner(agent: LlmAgent, app_name: str = "kiraya_guard") -> Runner:
    key = f"{app_name}:{agent.name}"
    if key not in _RUNNERS:
        _RUNNERS[key] = Runner(
            app_name=app_name,
            agent=agent,
            session_service=_service,
        )
    return _RUNNERS[key]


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

    The agent's validated output is stored in session state under ``output_key``
    by ADK's ``output_schema`` handling. We read it back after the run.

    ``images`` is an optional list of ``(raw_bytes, mime_type)`` tuples that are
    passed to the model as inline image parts (not truncated text).
    """
    agent.output_key = output_key

    app_name = "kiraya_guard"
    user_id = "smoke_user"
    session_id = f"{output_key}_{uuid.uuid4().hex}"

    _service.create_session_sync(
        app_name=app_name,
        user_id=user_id,
        session_id=session_id,
    )

    runner = _get_runner(agent, app_name=app_name)

    parts: list[types.Part] = [types.Part(text=prompt)]
    if images:
        for data, mime_type in images:
            parts.append(
                types.Part(inline_data=types.Blob(data=data, mime_type=mime_type))
            )

    new_message = types.Content(role="user", parts=parts)

    final_text = None
    max_attempts = 3
    for attempt in range(1, max_attempts + 1):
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
            break
        except Exception as exc:  # pragma: no cover – surface runtime errors
            msg = str(exc)
            is_transient = "503" in msg or "UNAVAILABLE" in msg or "429" in msg or "RESOURCE_EXHAUSTED" in msg
            if is_transient and attempt < max_attempts:
                delay = 1.5 * (2 ** (attempt - 1))
                logger.warning(
                    "[DEBUG] Transient model error on attempt %d/%d (%s). Retrying in %.1fs...",
                    attempt,
                    max_attempts,
                    msg[:120],
                    delay,
                )
                time.sleep(delay)
                continue
            logger.exception("Agent run failed: %s", exc)
            raise

    try:
        session = _service.get_session_sync(
            app_name=app_name, user_id=user_id, session_id=session_id
        )
        if session and session.state and output_key in session.state:
            return session.state[output_key]
    finally:
        try:
            _service.delete_session_sync(
                app_name=app_name, user_id=user_id, session_id=session_id
            )
        except Exception:
            pass

    if final_text:
        try:
            return json.loads(final_text)
        except json.JSONDecodeError:
            logger.warning("Final response was not valid JSON: %r", final_text[:200])
            return {"raw_text": final_text}

    return {}


async def run_agent_async(
    agent: LlmAgent,
    prompt: str,
    output_key: str,
    images: list[tuple[bytes, str]] | None = None,
) -> Any:
    """Async version of run_agent with circuit breaker, token logging, and session cleanup."""
    _check_circuit()
    agent.output_key = output_key

    app_name = "kiraya_guard"
    user_id = "smoke_user"
    session_id = f"{output_key}_{uuid.uuid4().hex}"

    await _service.create_session(
        app_name=app_name,
        user_id=user_id,
        session_id=session_id,
    )

    runner = _get_runner(agent, app_name=app_name)

    parts: list[types.Part] = [types.Part(text=prompt)]
    if images:
        for data, mime_type in images:
            parts.append(
                types.Part(inline_data=types.Blob(data=data, mime_type=mime_type))
            )

    new_message = types.Content(role="user", parts=parts)

    final_text = None
    max_attempts = 2
    timeout_sec = float(os.getenv("AGENT_TIMEOUT_SEC", "45"))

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

    for attempt in range(1, max_attempts + 1):
        try:
            final_text = await asyncio.wait_for(_consume_events(), timeout=timeout_sec)
            _record_success()
            _log_tokens(output_key, prompt, images, final_text)
            break
        except asyncio.TimeoutError:
            logger.warning("Agent run %s timed out after %.0fs (attempt %d/%d).", session_id, timeout_sec, attempt, max_attempts)
            if attempt < max_attempts:
                continue
            _record_failure()
            raise TimeoutError(f"AI request timed out after {int(timeout_sec)}s. Please try again.")
        except asyncio.CancelledError:
            logger.info("Agent run %s cancelled (client disconnected).", session_id)
            raise
        except Exception as exc:  # pragma: no cover
            msg = str(exc)
            is_transient = (
                "503" in msg
                or "UNAVAILABLE" in msg
                or "429" in msg
                or "RESOURCE_EXHAUSTED" in msg
            )
            if is_transient and attempt < max_attempts:
                delay = 1.5 * (2 ** (attempt - 1))
                logger.warning(
                    "Transient model error on attempt %d/%d (%s). Retrying in %.1fs...",
                    attempt,
                    max_attempts,
                    msg[:120],
                    delay,
                )
                await asyncio.sleep(delay)
                continue
            _record_failure()
            logger.exception("Async agent run failed: %s", exc)
            raise

    try:
        session = await _service.get_session(
            app_name=app_name, user_id=user_id, session_id=session_id
        )
        if session and session.state and output_key in session.state:
            return session.state[output_key]
    finally:
        try:
            await _service.delete_session(
                app_name=app_name, user_id=user_id, session_id=session_id
            )
        except Exception:
            pass

    if final_text:
        try:
            return json.loads(final_text)
        except json.JSONDecodeError:
            logger.warning("Final response was not valid JSON: %r", final_text[:200])
            return {"raw_text": final_text}

    return {}
