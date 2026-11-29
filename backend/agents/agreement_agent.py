"""Agreement agent — parses a tenancy agreement (text or image) and extracts
key terms, flagged clauses, and an Urdu explanation for the tenant."""

from __future__ import annotations

import base64
import json
import logging
import os
from typing import Any, List, Optional

from pydantic import BaseModel, Field
from google.adk.agents import LlmAgent
from google.adk.models import Gemini

from .runner_helper import run_agent, run_agent_async

logger = logging.getLogger(__name__)

MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")


class FlaggedClause(BaseModel):
    clause_type: str = Field(..., description="e.g. 'rent_increase', 'early_termination', 'deposit_forfeiture'")
    severity: str = Field("medium", description="low | medium | high")
    source_quote: str = Field(..., description="Exact text copied verbatim from the agreement")
    concern: str = Field(..., description="Why this clause may be unfair to the tenant")
    urdu_explanation: str = Field(..., description="Urdu (Nastaliq-safe plain text) explanation")


class AgreementOutput(BaseModel):
    document_type: str = Field("tenancy_agreement", description="tenancy_agreement | rent_receipt | notice | id_card | other")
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
        "First, identify document_type (tenancy_agreement, rent_receipt, notice, id_card, or other). "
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


def _decode_b64(image_b64: str) -> bytes:
    """Decode a base64 JPEG, stripping a data-URL prefix if present."""
    if "," in image_b64 and image_b64.startswith("data:"):
        image_b64 = image_b64.split(",", 1)[1]
    return base64.b64decode(image_b64)


def run_agreement_agent(agreement_text: Optional[str], image_base64: Optional[str]) -> dict:
    if not agreement_text and not image_base64:
        raise ValueError("agreement_text or image_base64 is required")

    prompt_parts: list[str] = []
    images: list[tuple[bytes, str]] = []

    if agreement_text:
        prompt_parts.append(f"Agreement text:\n{agreement_text}")
    if image_base64:
        images.append((_decode_b64(image_base64), "image/jpeg"))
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
        images.append((_decode_b64(image_base64), "image/jpeg"))
        prompt_parts.append("Agreement image (attached as inline image):")

    prompt = "\n\n".join(prompt_parts)

    data = await run_agent_async(_AGREEMENT_AGENT, prompt, "agreement_output", images=images)

    if isinstance(data, dict):
        return data
    if hasattr(data, "model_dump"):
        return data.model_dump()
    return json.loads(data)
