"""Unit tests for backend security hardening."""

from __future__ import annotations

import os
import sys
from unittest.mock import patch

from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import main
from agents.advocate_agent import sanitize_demand_letter_html

client = TestClient(main.app)


def test_fail_closed_auth_in_production(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.delenv("ALLOW_DEV_AUTH_BYPASS", raising=False)
    monkeypatch.setattr(main, "_SUPABASE_JWT_SECRET", "")

    resp = client.get("/cases")
    assert resp.status_code == 503


def test_unowned_case_cannot_be_hijacked_or_read():
    case_id = "unowned-test-case"
    main._write_case(
        case_id,
        {
            "user_id": None,
            "endpoint": "/agreement",
            "share_token": "secret-share-tok",
            "result": {"approved": True},
        },
    )
    try:
        # Authenticated dev user should NOT be able to read or claim an unowned case
        assert client.get(f"/cases/{case_id}").status_code == 403
        assert client.patch(f"/cases/{case_id}", json={"title": "Hijacked"}).status_code == 403
        assert client.post(f"/cases/{case_id}/ack").status_code == 403
        assert main._read_case(case_id)["user_id"] is None

        # Valid share_token returns redacted projection without user_id or share_token
        shared = client.get(f"/cases/{case_id}?token=secret-share-tok")
        assert shared.status_code == 200
        body = shared.json()
        assert "user_id" not in body
        assert "share_token" not in body
    finally:
        main._IN_MEMORY_CASES.pop(case_id, None)


def test_sanitize_demand_letter_html_strips_xss():
    dirty = (
        '<div dir="rtl" lang="ur" onclick="alert(1)">'
        "<p><strong>نوٹس</strong></p>"
        '<script>alert("xss")</script>'
        '<img src=x onerror="fetch(\'https://evil.test\')">'
        "<ul><li>Item 1</li></ul>"
        "</div>"
    )
    clean = sanitize_demand_letter_html(dirty)
    assert "<script" not in clean.lower()
    assert "onerror" not in clean.lower()
    assert "onclick" not in clean.lower()
    assert "<img" not in clean.lower()
    assert '<div dir="rtl" lang="ur">' in clean
    assert "<p><strong>نوٹس</strong></p>" in clean
    assert "<ul><li>Item 1</li></ul>" in clean


def test_moveout_rejects_oversized_payload():
    huge = {"notes": "x" * 600_000}
    resp = client.post("/moveout", json={"move_in_record": huge, "move_out_record": {"ok": True}})
    assert resp.status_code == 422


def test_security_headers_present():
    resp = client.get("/health")
    assert resp.headers.get("X-Content-Type-Options") == "nosniff"
    assert resp.headers.get("X-Frame-Options") == "DENY"
    assert resp.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"

    cases_resp = client.get("/cases")
    assert cases_resp.headers.get("Cache-Control") == "no-store"


def test_es256_jwt_falls_back_to_supabase_auth(monkeypatch):
    import base64
    import json

    monkeypatch.setattr(main, "_SUPABASE_JWT_SECRET", "some-hs256-secret")
    header = base64.urlsafe_b64encode(json.dumps({"alg": "ES256", "typ": "JWT"}).encode()).decode().rstrip("=")
    payload = base64.urlsafe_b64encode(json.dumps({"sub": "user-123"}).encode()).decode().rstrip("=")
    fake_es256 = f"{header}.{payload}.fakesig"

    with patch("main._verify_via_supabase_api", return_value={"sub": "user-123", "role": "authenticated"}):
        claims = main._verify_bearer(fake_es256)
    assert claims["sub"] == "user-123"


def test_inspect_rate_limit_enforced(monkeypatch):
    with main._ip_lock:
        main._IP_WINDOWS.clear()
        main._GLOBAL_WINDOW.clear()
    monkeypatch.setattr(main, "_RPM_LIMIT", 1)
    with patch("main.run_inspector_agent", return_value={"room": "Bedroom", "defects": []}):
        r1 = client.post("/inspect", json={"room": "Bedroom", "frames": ["ZmFrZQ=="]})
        r2 = client.post("/inspect", json={"room": "Bedroom", "frames": ["ZmFrZQ=="]})
    assert r1.status_code == 200
    assert r2.status_code == 429
