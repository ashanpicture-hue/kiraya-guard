"""Smoke test — posts sample JSON to all 3 endpoints and prints results."""

from __future__ import annotations

import json
import sys
import os

# Ensure /backend is importable
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)

AGREEMENT_TEXT = """
TENANCY AGREEMENT

1. Rent: PKR 50,000 per month.
2. Security deposit: PKR 100,000 refundable.
3. Notice period: 2 months.
4. The landlord may increase rent at any time without notice.
5. The tenant forfeits the entire deposit if they terminate early.
"""

FABRICATED_AGREEMENT = """
TENANCY AGREEMENT

1. Rent: PKR 50,000 per month.
2. Security deposit: PKR 100,000 refundable.
"""


def test_agreement_valid():
    print("\n=== /agreement (valid) ===")
    resp = client.post("/agreement", json={"agreement_text": AGREEMENT_TEXT})
    print(resp.status_code)
    print(json.dumps(resp.json(), indent=2, ensure_ascii=False))
    result = resp.json()["result"]
    assert result["approved"] is True, f"Expected approved=True, got {result}"
    print("✅ agreement approved=true")


def test_agreement_fabricated():
    print("\n=== /agreement (fabricated clause, no source_quote) ===")
    resp = client.post("/agreement", json={"agreement_text": FABRICATED_AGREEMENT})
    print(resp.status_code)
    print(json.dumps(resp.json(), indent=2, ensure_ascii=False))
    result = resp.json()["result"]
    # The agent may still flag clauses; the checker should reject those without source_quote
    print(f"approved={result['approved']}, rejected={result['rejected_items']}")


def test_inspect():
    print("\n=== /inspect ===")
    resp = client.post(
        "/inspect",
        json={
            "room": "bedroom",
            "frames": ["base64frame1", "base64frame2"],
            "narration": "Crack on the north wall near the window.",
        },
    )
    print(resp.status_code)
    print(json.dumps(resp.json(), indent=2, ensure_ascii=False))
    result = resp.json()["result"]
    print(f"approved={result['approved']}")


def test_moveout():
    print("\n=== /moveout ===")
    resp = client.post(
        "/moveout",
        json={
            "move_in_record": {
                "room": "bedroom",
                "defects": [],
                "frames": [{"frame_id": "f1", "url": "base64..."}],
            },
            "move_out_record": {
                "room": "bedroom",
                "defects": [
                    {
                        "type": "cracked_tile",
                        "location": "kitchen",
                        "severity": "medium",
                        "frame_id": "f2",
                        "timestamp": "00:00:05",
                    }
                ],
                "frames": [{"frame_id": "f2", "url": "base64..."}],
            },
        },
    )
    print(resp.status_code)
    print(json.dumps(resp.json(), indent=2, ensure_ascii=False))
    result = resp.json()["result"]
    print(f"approved={result['approved']}")


if __name__ == "__main__":
    test_agreement_valid()
    test_agreement_fabricated()
    test_inspect()
    test_moveout()
    print("\n✅ All smoke tests completed")
