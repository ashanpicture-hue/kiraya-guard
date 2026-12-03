"""Inspector agent — records move-in / move-out condition from frames."""

from __future__ import annotations

import base64
import binascii
import hashlib
import json
import logging
import os
from typing import List, Optional

from pydantic import BaseModel, Field
from google.adk.agents import LlmAgent
from google.adk.models import Gemini

from .runner_helper import InvalidImageError, run_agent

logger = logging.getLogger(__name__)

MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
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
    is_valid_room_image: bool = Field(
        True,
        description=(
            "True ONLY if every uploaded image is a real photo of a residential room, "
            "property interior/exterior, or household fixture/surface matching the inspection context. "
            "False if any image is a screenshot (e.g. Zoom call, phone/desktop UI, chat, webpage, code), "
            "meme, selfie/portrait, document, unrelated object, or clearly a different room type than requested."
        ),
    )
    detected_subject: Optional[str] = Field(
        None,
        description=(
            "Short noun phrase describing what the invalid image actually shows when is_valid_room_image is False "
            "(e.g. 'a Zoom video call screenshot', 'a phone screenshot', 'a kitchen', 'a selfie')."
        ),
    )
    rejection_reason: Optional[str] = Field(
        None,
        description=(
            "Clear user-facing message when is_valid_room_image is False, e.g. "
            "\"This isn't a picture of a Bedroom — it appears to be a Zoom screenshot. Please upload a real photo of the Bedroom.\""
        ),
    )
    defects: List[Defect] = Field(default_factory=list)


_INSPECTOR_AGENT = LlmAgent(
    name="inspector_agent",
    model=Gemini(model=MODEL),
    output_schema=InspectorOutput,
    instruction=(
        "You are a property condition inspector. Given a room name and a list of "
        "images (attached as inline images, in order) plus optional narration, "
        "FIRST verify that EVERY uploaded image is a genuine photo in the property/room inspection niche:\n"
        "- If Room is a specific room (e.g. 'Bedroom', 'Kitchen', 'Bathroom', 'Living Room', etc. — "
        "anything other than 'move-in' or 'move-out'), every image MUST be a real photo of that room "
        "or a wall, floor, ceiling, or fixture inside that room.\n"
        "- If Room is 'move-in' or 'move-out', every image MUST be a real photo of a residential room, "
        "property interior/exterior, wall, floor, ceiling, or household fixture/appliance.\n"
        "- Reject screenshots (Zoom/Teams/Meet calls, desktop or mobile UI, chats, webpages, code editors), "
        "memes, selfies/portraits, text documents, receipts, or clearly unrelated subjects/rooms.\n"
        "If ANY image fails this check: set is_valid_room_image=false, set detected_subject to what it actually "
        "shows (e.g. 'a Zoom screenshot'), set defects=[], and set rejection_reason to a clear message stating "
        "that this isn't a picture of the requested room/property and what it appears to be instead "
        "(e.g. \"This isn't a picture of a Bedroom — it appears to be a Zoom screenshot. Please upload a real photo of the Bedroom.\").\n"
        "If all images are valid: set is_valid_room_image=true and identify defects. "
        "Each defect must have: type, category (plumbing, electrical, walls, flooring, fixtures, or other), "
        "location, severity (low/medium/high), confidence (0.0 to 1.0), frame_id (e.g. 'frame_0', 'frame_1'), "
        "timestamp, and narration_ref (if user narration mentioned it, cite it). "
        "Return ONLY valid JSON matching the output schema."
    ),
)


def _decode_image(image_b64: str) -> tuple[bytes, str]:
    """Decode a base64 image, returning (raw_bytes, mime_type)."""
    mime_type = "image/jpeg"
    if "," in image_b64 and image_b64.startswith("data:"):
        header, image_b64 = image_b64.split(",", 1)
        mime_part = header[5:].split(";", 1)[0].strip().lower()
        if mime_part in ("image/jpeg", "image/jpg", "image/png", "image/webp"):
            mime_type = "image/jpeg" if mime_part == "image/jpg" else mime_part
    try:
        raw = base64.b64decode(image_b64, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise InvalidImageError("Invalid image data. Please upload a valid JPEG or PNG photo.") from exc
    if not raw:
        raise InvalidImageError("Uploaded image is empty. Please upload a valid photo.")
    return raw, mime_type


def _validate_inspector_result(room: str, result: dict) -> None:
    """Raise InvalidImageError if the model flagged the image(s) as off-niche."""
    if result.get("is_valid_room_image", True):
        return
    detected = (result.get("detected_subject") or "").strip()
    reason = (result.get("rejection_reason") or "").strip()
    if not reason:
        is_generic_move = room.strip().lower() in {"move-in", "move-out", "move in", "move out"}
        subject_part = f" — it appears to be {detected}" if detected else ""
        if is_generic_move:
            reason = (
                f"This doesn't look like a picture of a room or property for {room}{subject_part}. "
                "Please upload real photos of the room or property."
            )
        else:
            reason = (
                f"This isn't a picture of a {room}{subject_part}. "
                f"Please upload a real photo of the {room}."
            )
    raise InvalidImageError(reason)


def run_inspector_agent(room: str, frames: list[str], narration: Optional[str] = None) -> dict:
    if not frames:
        raise ValueError("frames is required")

    images: list[tuple[bytes, str]] = []
    seen_hashes: set[str] = set()
    kept_indices: list[int] = []
    for idx, f in enumerate(frames):
        raw, mime_type = _decode_image(f)
        digest = hashlib.md5(raw).hexdigest()
        if digest in seen_hashes:
            continue
        seen_hashes.add(digest)
        images.append((raw, mime_type))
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

    _validate_inspector_result(room, result)
    return result
