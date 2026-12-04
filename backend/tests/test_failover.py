"""Unit tests for Gemini API key and model failover in runner_helper."""

from __future__ import annotations

import asyncio
from types import SimpleNamespace

import pytest
from google.adk.agents import LlmAgent
from google.adk.models import Gemini

import agents.runner_helper as rh


@pytest.fixture(autouse=True)
def _reset_runner_state(monkeypatch):
    rh._RUNNERS.clear()
    rh._CONSECUTIVE_ERRORS = 0
    rh._CIRCUIT_OPEN_UNTIL = 0.0
    for var in (
        "GOOGLE_API_KEY",
        "GEMINI_API_KEY",
        "GEMINI_FALLBACK_KEYS",
        "GOOGLE_API_KEYS",
        "GEMINI_API_KEYS",
        "GEMINI_FALLBACK_MODELS",
        "AGENT_TIMEOUT_SEC",
    ):
        monkeypatch.delenv(var, raising=False)


def test_get_api_keys_dedup_and_order(monkeypatch):
    monkeypatch.setenv("GOOGLE_API_KEY", "key-1")
    monkeypatch.setenv("GEMINI_FALLBACK_KEYS", "key-2, key-1, key-3, ")
    assert rh._get_api_keys() == ["key-1", "key-2", "key-3"]


def test_get_models_dedup_and_order(monkeypatch):
    monkeypatch.setenv("GEMINI_FALLBACK_MODELS", "gemini-2.5-flash-lite, gemini-2.5-flash, gemini-2.0-flash")
    assert rh._get_models("gemini-2.5-flash") == [
        "gemini-2.5-flash",
        "gemini-2.5-flash-lite",
        "gemini-2.0-flash",
    ]


def test_failover_planner_prefers_model_on_503():
    planner = rh._FailoverPlanner(["m1", "m2"], ["k1", "k2"])
    assert planner.current == ("m1", 0)
    assert planner.next_target(prefer_switch_model=True) == ("m2", 0)
    assert planner.next_target(prefer_switch_model=False) == ("m2", 1)
    assert planner.next_target(prefer_switch_model=True) == ("m1", 1)
    assert planner.next_target(prefer_switch_model=True) is None


def test_failover_planner_prefers_key_on_429():
    planner = rh._FailoverPlanner(["m1", "m2"], ["k1", "k2"])
    assert planner.current == ("m1", 0)
    assert planner.next_target(prefer_switch_model=False) == ("m1", 1)
    assert planner.next_target(prefer_switch_model=True) == ("m2", 1)
    assert planner.next_target(prefer_switch_model=False) == ("m2", 0)
    assert planner.next_target(prefer_switch_model=False) is None


def _make_dummy_agent(model_name: str = "gemini-2.5-flash") -> LlmAgent:
    return LlmAgent(
        name="dummy_agent",
        model=Gemini(model=model_name),
        instruction="Return JSON.",
    )


def test_run_agent_async_rolls_model_on_503_then_key_on_429(monkeypatch):
    monkeypatch.setenv("GOOGLE_API_KEY", "k-primary")
    monkeypatch.setenv("GEMINI_FALLBACK_KEYS", "k-backup")
    monkeypatch.setenv("GEMINI_FALLBACK_MODELS", "gemini-2.5-flash-lite")

    calls: list[tuple[str, str | None]] = []

    class FakeRunner:
        def __init__(self, variant: LlmAgent):
            self.model_name = variant.model.model
            self.api_key = (variant.model.client_kwargs or {}).get("api_key")

        async def run_async(self, *, user_id, session_id, new_message):
            calls.append((self.model_name, self.api_key))
            if self.model_name == "gemini-2.5-flash" and self.api_key == "k-primary":
                raise RuntimeError("503 UNAVAILABLE. This model is currently experiencing high demand.")
            if self.model_name == "gemini-2.5-flash-lite" and self.api_key == "k-primary":
                raise RuntimeError("429 RESOURCE_EXHAUSTED.")
            part = SimpleNamespace(text='{"ok": true}')
            event = SimpleNamespace(
                is_final_response=lambda: True,
                content=SimpleNamespace(parts=[part]),
            )
            yield event

    monkeypatch.setattr(
        rh,
        "_get_runner",
        lambda variant, app_name="kiraya_guard", variant_tag="default": FakeRunner(variant),
    )

    result = asyncio.run(rh.run_agent_async(_make_dummy_agent(), "hello", "dummy_out"))
    assert result == {"ok": True}
    assert calls == [
        ("gemini-2.5-flash", "k-primary"),
        ("gemini-2.5-flash-lite", "k-primary"),
        ("gemini-2.5-flash-lite", "k-backup"),
    ]
    assert rh._CONSECUTIVE_ERRORS == 0


def test_run_agent_sync_rolls_model_on_503(monkeypatch):
    monkeypatch.setenv("GOOGLE_API_KEY", "k-primary")
    monkeypatch.setenv("GEMINI_FALLBACK_MODELS", "gemini-2.5-flash-lite")

    calls: list[str] = []

    class FakeRunner:
        def __init__(self, variant: LlmAgent):
            self.model_name = variant.model.model

        def run(self, *, user_id, session_id, new_message):
            calls.append(self.model_name)
            if self.model_name == "gemini-2.5-flash":
                raise RuntimeError("503 UNAVAILABLE")
            part = SimpleNamespace(text='{"status": "recovered"}')
            event = SimpleNamespace(
                is_final_response=lambda: True,
                content=SimpleNamespace(parts=[part]),
            )
            yield event

    monkeypatch.setattr(
        rh,
        "_get_runner",
        lambda variant, app_name="kiraya_guard", variant_tag="default": FakeRunner(variant),
    )

    result = rh.run_agent(_make_dummy_agent(), "hello", "dummy_out")
    assert result == {"status": "recovered"}
    assert calls == ["gemini-2.5-flash", "gemini-2.5-flash-lite"]


def test_non_retriable_error_does_not_failover(monkeypatch):
    monkeypatch.setenv("GOOGLE_API_KEY", "k-primary")
    monkeypatch.setenv("GEMINI_FALLBACK_KEYS", "k-backup")
    monkeypatch.setenv("GEMINI_FALLBACK_MODELS", "gemini-2.5-flash-lite")

    calls: list[tuple[str, str | None]] = []

    class FakeRunner:
        def __init__(self, variant: LlmAgent):
            self.model_name = variant.model.model
            self.api_key = (variant.model.client_kwargs or {}).get("api_key")

        async def run_async(self, *, user_id, session_id, new_message):
            calls.append((self.model_name, self.api_key))
            raise ValueError("400 INVALID_ARGUMENT: bad request payload")
            yield  # pragma: no cover

    monkeypatch.setattr(
        rh,
        "_get_runner",
        lambda variant, app_name="kiraya_guard", variant_tag="default": FakeRunner(variant),
    )

    with pytest.raises(ValueError, match="400 INVALID_ARGUMENT"):
        asyncio.run(rh.run_agent_async(_make_dummy_agent(), "hello", "dummy_out"))
    assert calls == [("gemini-2.5-flash", "k-primary")]
