"""Unit tests for off-niche image rejection in inspector, agreement, and FastAPI endpoints."""

from __future__ import annotations

import base64
import os
import sys
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from agents.agreement_agent import run_agreement_agent
from agents.inspector_agent import _decode_image, run_inspector_agent
from agents.runner_helper import InvalidImageError
from main import app

SAMPLE_PNG_B64 = "data:image/png;base64," + base64.b64encode(b"\x89PNG\r\n\x1a\nfake").decode()
SAMPLE_JPG_B64 = base64.b64encode(b"\xff\xd8\xff\xe0fake").decode()


def test_decode_image_mime_and_errors():
    raw, mime = _decode_image(SAMPLE_PNG_B64)
    assert mime == "image/png"
    assert raw.startswith(b"\x89PNG")

    raw_jpg, mime_jpg = _decode_image(SAMPLE_JPG_B64)
    assert mime_jpg == "image/jpeg"
    assert raw_jpg.startswith(b"\xff\xd8")

    with pytest.raises(InvalidImageError):
        _decode_image("not-valid-base64!!!")

    with pytest.raises(InvalidImageError):
        _decode_image("")


def test_inspector_rejects_zoom_screenshot_for_bedroom():
    fake_output = {
        "room": "Bedroom",
        "is_valid_room_image": False,
        "detected_subject": "a Zoom video call screenshot",
        "rejection_reason": "This isn't a picture of a Bedroom — it appears to be a Zoom video call screenshot. Please upload a real photo of the Bedroom.",
        "defects": [],
    }
    with patch("agents.inspector_agent.run_agent", return_value=fake_output):
        with pytest.raises(InvalidImageError, match="Bedroom"):
            run_inspector_agent("Bedroom", [SAMPLE_PNG_B64])


def test_inspector_rejects_with_fallback_message_for_moveout():
    fake_output = {
        "room": "move-out",
        "is_valid_room_image": False,
        "detected_subject": "a Zoom screenshot",
        "rejection_reason": None,
        "defects": [],
    }
    with patch("agents.inspector_agent.run_agent", return_value=fake_output):
        with pytest.raises(InvalidImageError, match="Zoom screenshot"):
            run_inspector_agent("move-out", [SAMPLE_PNG_B64])


def test_inspector_accepts_valid_room_image():
    fake_output = {
        "room": "Bedroom",
        "is_valid_room_image": True,
        "defects": [
            {
                "type": "wall_crack",
                "category": "walls",
                "location": "north wall",
                "severity": "low",
                "confidence": 0.9,
                "frame_id": "frame_0",
            }
        ],
    }
    with patch("agents.inspector_agent.run_agent", return_value=fake_output):
        res = run_inspector_agent("Bedroom", [SAMPLE_JPG_B64])
    assert res["is_valid_room_image"] is True
    assert len(res["defects"]) == 1


def test_agreement_rejects_non_document_image():
    fake_output = {
        "document_type": "other",
        "is_valid_document_image": False,
        "detected_subject": "a Zoom screenshot",
        "rejection_reason": "This doesn't look like a tenancy agreement — it appears to be a Zoom screenshot.",
        "urdu_explanation": "",
    }
    with patch("agents.agreement_agent.run_agent", return_value=fake_output):
        with pytest.raises(InvalidImageError, match="Zoom screenshot"):
            run_agreement_agent(None, SAMPLE_PNG_B64)


def test_inspect_endpoint_returns_422_on_invalid_image():
    client = TestClient(app)
    with patch(
        "main.run_inspector_agent",
        side_effect=InvalidImageError("This isn't a picture of a Bedroom — it appears to be a Zoom screenshot."),
    ):
        resp = client.post(
            "/inspect",
            json={"room": "Bedroom", "frames": [SAMPLE_PNG_B64]},
        )
    assert resp.status_code == 422
    assert "Bedroom" in resp.json()["detail"]
