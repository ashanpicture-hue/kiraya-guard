"""Agreement agent — parses a tenancy agreement (text or image) and extracts
key terms, flagged clauses, and an Urdu explanation for the tenant."""

from __future__ import annotations

import base64
import binascii
import json
import logging
import os
from typing import Any, List, Optional

from pydantic import BaseModel, Field
from google.adk.agents import LlmAgent
from google.adk.models import Gemini

from .runner_helper import InvalidImageError, run_agent, run_agent_async

logger = logging.getLogger(__name__)

MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")


class FlaggedClause(BaseModel):
    clause_type: str = Field(..., description="e.g. 'rent_increase', 'early_termination', 'deposit_forfeiture'")
    severity: str = Field("medium", description="low | medium | high")
    source_quote: str = Field(..., description="Exact text copied verbatim from the agreement")
    concern: str = Field(..., description="Why this clause may be unfair to the tenant")
    urdu_explanation: str = Field(..., description="Urdu (Nastaliq-safe plain text) explanation")


class AgreementOutput(BaseModel):
    document_type: str = Field("tenancy_agreement", description="tenancy_agreement | rent_receipt | notice | id_card | other")
    is_valid_document_image: bool = Field(
        True,
        description=(
            "True if agreement_text was provided OR the uploaded image is a real document "
            "(tenancy agreement, contract, rent receipt, legal notice, or ID card). "
            "False if an image was uploaded and it is clearly NOT a document "
            "(e.g. a Zoom screenshot, meme, selfie, room photo, or unrelated picture)."
        ),
    )
    detected_subject: Optional[str] = Field(
        None,
        description=(
            "Short noun phrase describing what the uploaded image actually shows when is_valid_document_image is False "
            "(e.g. 'a Zoom screenshot', 'a bedroom photo', 'a selfie')."
        ),
    )
    rejection_reason: Optional[str] = Field(
        None,
        description=(
            "Clear user-facing message when is_valid_document_image is False, e.g. "
            "\"This doesn't look like a tenancy agreement or rental document — it appears to be a Zoom screenshot.\""
        ),
    )
    rent: Optional[float] = Field(None, description="Monthly rent amount")
    deposit: Optional[float] = Field(None, description="Security deposit amount")
    notice_period: Optional[str] = Field(None, description="Notice period e.g. '2 months'")
    increase_clauses: List[str] = Field(default_factory=list, description="Raw rent-increase clause texts")
    conflicts: List[str] = Field(default_factory=list, description="Contradicting clauses found in the agreement")
    flagged_clauses: List[FlaggedClause] = Field(default_factory=list)
    plain_summary: Optional[str] = Field(None, description="2-3 sentence plain English 'What this means for you' summary")
    urdu_explanation: str = Field(..., description="Urdu summary of the agreement for the tenant")


_AGREEMENT_AGENT = LlmAgent(
    name="agreement_agent",
    model=Gemini(model=MODEL),
    output_schema=AgreementOutput,
    instruction=(
        "You are a tenancy-agreement analyst for tenants in Pakistan. "
        "First, if an image is attached and no agreement text is provided, verify that the image actually shows "
        "a document (tenancy_agreement, rent_receipt, notice, or id_card). "
        "If the image is NOT a document (for example: a Zoom screenshot, phone/desktop UI, meme, selfie, room photo, "
        "or unrelated picture), set is_valid_document_image=false, document_type='other', "
        "detected_subject to what it actually shows, and rejection_reason to a clear message explaining that "
        "this isn't a tenancy agreement or rental document and what it appears to be instead "
        "(and set urdu_explanation=''). "
        "Otherwise set is_valid_document_image=true, identify document_type (tenancy_agreement, rent_receipt, notice, id_card, or other). "
        "Read the agreement text (Urdu or English) and extract: rent, deposit, "
        "notice_period, increase_clauses, conflicts (any contradicting clauses), and flagged_clauses. "
        "Tag each flagged clause with severity: 'high', 'medium', or 'low'. "
        "Every flagged clause MUST include source_quote — the exact text copied "
        "verbatim from the agreement. Do not invent quotes. "
        "Provide plain_summary (2-3 plain English sentences: what this means for the tenant) "
        "and urdu_explanation in plain Urdu text (Nastaliq-safe, no HTML). "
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


def _validate_agreement_result(result: dict, has_image: bool, has_text: bool) -> None:
    """Raise InvalidImageError when an image-only agreement upload is not a document."""
    if not has_image or has_text:
        return
    if result.get("is_valid_document_image", True):
        return
    detected = (result.get("detected_subject") or "").strip()
    reason = (result.get("rejection_reason") or "").strip()
    if not reason:
        subject_part = f" — it appears to be {detected}" if detected else ""
        reason = (
            f"This doesn't look like a tenancy agreement or rental document{subject_part}. "
            "Please upload a photo of your tenancy agreement or paste the agreement text."
        )
    raise InvalidImageError(reason)


def run_agreement_agent(agreement_text: Optional[str], image_base64: Optional[str]) -> dict:
    if not agreement_text and not image_base64:
        raise ValueError("agreement_text or image_base64 is required")

    prompt_parts: list[str] = []
    images: list[tuple[bytes, str]] = []

    if agreement_text:
        prompt_parts.append(f"Agreement text:\n{agreement_text}")
    if image_base64:
        raw, mime_type = _decode_image(image_base64)
        images.append((raw, mime_type))
        prompt_parts.append("Agreement image (attached as inline image):")

    prompt = "\n\n".join(prompt_parts)

    try:
        data = run_agent(_AGREEMENT_AGENT, prompt, "agreement_output", images=images)
    except Exception as exc:  # pragma: no cover
        logger.exception("agreement_agent run failed")
        raise

    if isinstance(data, dict):
        result = data
    elif hasattr(data, "model_dump"):
        result = data.model_dump()
    else:
        result = json.loads(data)

    _validate_agreement_result(result, bool(image_base64), bool(agreement_text and agreement_text.strip()))
    return result


async def run_agreement_agent_async(
    agreement_text: Optional[str], image_base64: Optional[str]
) -> dict:
    if not agreement_text and not image_base64:
        raise ValueError("agreement_text or image_base64 is required")

    prompt_parts: list[str] = []
    images: list[tuple[bytes, str]] = []

    if agreement_text:
        prompt_parts.append(f"Agreement text:\n{agreement_text}")
    if image_base64:
        raw, mime_type = _decode_image(image_base64)
        images.append((raw, mime_type))
        prompt_parts.append("Agreement image (attached as inline image):")

    prompt = "\n\n".join(prompt_parts)

    data = await run_agent_async(_AGREEMENT_AGENT, prompt, "agreement_output", images=images)

    if isinstance(data, dict):
        result = data
    elif hasattr(data, "model_dump"):
        result = data.model_dump()
    else:
        result = json.loads(data)

    _validate_agreement_result(result, bool(image_base64), bool(agreement_text and agreement_text.strip()))
    return result
