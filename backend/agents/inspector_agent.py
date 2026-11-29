"""Inspector agent — records move-in / move-out condition from frames."""

from __future__ import annotations

import base64
import hashlib
import json
import logging
import os
from typing import List, Optional

from pydantic import BaseModel, Field
from google.adk.agents import LlmAgent
from google.adk.models import Gemini

from .runner_helper import run_agent

logger = logging.getLogger(__name__)

MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
MAX_FRAMES = 12


class Defect(BaseModel):
    type: str = Field(..., description="e.g. 'cracked_tile', 'stained_carpet', 'broken_window'")
    category: str = Field("other", description="plumbing | electrical | walls | flooring | fixtures | other")
    location: str = Field(..., description="Where in the room the defect is")
    severity: str = Field(..., description="low | medium | high")
    confidence: float = Field(0.85, description="Model confidence between 0.0 and 1.0")
    frame_id: str = Field(..., description="Identifier of the frame showing this defect (e.g. 'frame_0')")
    timestamp: Optional[str] = Field(None, description="Timestamp within the frame/video")
    narration_ref: Optional[str] = Field(None, description="How this relates to user's spoken narration, if any")


class InspectorOutput(BaseModel):
    room: str
    defects: List[Defect] = Field(default_factory=list)


_INSPECTOR_AGENT = LlmAgent(
    name="inspector_agent",
    model=Gemini(model=MODEL),
    output_schema=InspectorOutput,
    instruction=(
        "You are a property condition inspector. Given a room name and a list of "
        "JPEG frames (attached as inline images, in order) plus optional narration, "
        "identify defects. Each defect must have: type, category (plumbing, electrical, "
        "walls, flooring, fixtures, or other), location, severity (low/medium/high), "
        "confidence (0.0 to 1.0), frame_id (e.g. 'frame_0', 'frame_1'), timestamp, and "
        "narration_ref (if user narration mentioned it, cite it). "
        "Return ONLY valid JSON matching the output schema."
    ),
)


def _decode_b64(image_b64: str) -> bytes:
    """Decode a base64 JPEG, stripping a data-URL prefix if present."""
    if "," in image_b64 and image_b64.startswith("data:"):
        image_b64 = image_b64.split(",", 1)[1]
    return base64.b64decode(image_b64)


def run_inspector_agent(room: str, frames: list[str], narration: Optional[str] = None) -> dict:
    if not frames:
        raise ValueError("frames is required")

    images: list[tuple[bytes, str]] = []
    seen_hashes: set[str] = set()
    kept_indices: list[int] = []
    for idx, f in enumerate(frames):
        raw = _decode_b64(f)
        digest = hashlib.md5(raw).hexdigest()
        if digest in seen_hashes:
            continue
        seen_hashes.add(digest)
        images.append((raw, "image/jpeg"))
        kept_indices.append(idx)
        if len(images) >= MAX_FRAMES:
            break

    frame_refs = "\n".join(f"- frame_{idx}" for idx in kept_indices)

    prompt = (
        f"Room: {room}\n"
        f"Narration: {narration or 'none'}\n"
        f"Frames (attached as inline images, in order):\n{frame_refs}\n"
    )

    try:
        data = run_agent(_INSPECTOR_AGENT, prompt, "inspector_output", images=images)
    except Exception as exc:  # pragma: no cover
        logger.exception("inspector_agent run failed")
        raise

    if isinstance(data, dict):
        result = data
    elif hasattr(data, "model_dump"):
        result = data.model_dump()
    else:
        result = json.loads(data)
    return result
