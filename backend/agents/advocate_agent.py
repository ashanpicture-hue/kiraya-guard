"""Advocate agent — compares move-in vs move-out records and drafts a
deposit-return demand letter in Urdu."""

from __future__ import annotations

import html
import json
import logging
import os
import re
from html.parser import HTMLParser
from typing import List, Optional

from pydantic import BaseModel, Field
from google.adk.agents import LlmAgent
from google.adk.models import Gemini

from .humanize import COMMON_RULES, LETTER_RULES, humanize_output
from .runner_helper import run_agent

logger = logging.getLogger(__name__)

MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")


class Difference(BaseModel):
    item: str = Field(..., description="What changed, e.g. 'kitchen tile'")
    label: str = Field(..., description="normal_wear | tenant_damage")
    move_in_frame_id: str = Field(..., description="Frame id from move-in record")
    move_out_frame_id: str = Field(..., description="Frame id from move-out record")
    estimated_repair_cost: Optional[str] = Field(None, description="Approximate repair cost range in PKR, e.g. 'PKR 1,500 - 3,000'")


class AdvocateOutput(BaseModel):
    differences: List[Difference] = Field(default_factory=list)
    demand_letter_html: str = Field(..., description="Printable Urdu demand letter HTML")
    escalation_steps: List[str] = Field(default_factory=list, description="Next steps if landlord does not respond")


_ADVOCATE_AGENT = LlmAgent(
    name="advocate_agent",
    model=Gemini(model=MODEL),
    output_schema=AdvocateOutput,
    instruction=(
        "You are a tenant-rights advocate in Pakistan. Compare the move-in record "
        "and move-out record. For each difference, label it 'normal_wear' or "
        "'tenant_damage', include move_in_frame_id and move_out_frame_id, and provide "
        "an approximate estimated_repair_cost in PKR if applicable. "
        "Draft a printable deposit-return demand letter in Urdu (Nastaliq-safe "
        "plain text inside HTML) that explicitly cites the move_in_frame_id and "
        "move_out_frame_id evidence. Also include escalation_steps if the landlord "
        "does not respond (e.g., formal legal notice, Rent Controller / Tribunal). "
        "Return ONLY valid JSON matching the output schema.\n\n"
        + COMMON_RULES
        + "\n\n"
        + LETTER_RULES
    ),
)


def _sanitize_record(record: dict) -> dict:
    """Strip large base64 data URLs from records before sending as text prompt."""
    sanitized = dict(record)
    frames = record.get("frames")
    if isinstance(frames, list):
        clean_frames = []
        for idx, frame in enumerate(frames):
            if isinstance(frame, dict):
                entry = {k: v for k, v in frame.items() if k not in ("dataUrl", "url")}
                entry.setdefault("frame_id", f"frame_{idx}")
                clean_frames.append(entry)
            elif isinstance(frame, str):
                clean_frames.append({"frame_id": f"frame_{idx}"})
        sanitized["frames"] = clean_frames
    return sanitized


_ALLOWED_TAGS = frozenset({"div", "p", "ul", "ol", "li", "strong", "b", "em", "br", "span"})
_VOID_TAGS = frozenset({"br"})
_DROP_CONTENT_TAGS = frozenset({"script", "style", "iframe", "object", "embed", "svg", "math"})


class _LetterSanitizer(HTMLParser):
    """Allowlist HTML sanitizer for LLM-generated demand letters."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=False)
        self.out: list[str] = []
        self._drop_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, Optional[str]]]) -> None:
        t = tag.lower()
        if t in _DROP_CONTENT_TAGS:
            self._drop_depth += 1
            return
        if self._drop_depth or t not in _ALLOWED_TAGS:
            return
        safe_attrs: list[str] = []
        for k, v in attrs:
            kl = k.lower()
            if kl == "dir" and v and v.lower() in ("ltr", "rtl", "auto"):
                safe_attrs.append(f'dir="{v.lower()}"')
            elif kl == "lang" and v and re.fullmatch(r"[A-Za-z0-9-]{1,15}", v):
                safe_attrs.append(f'lang="{v}"')
        attr_str = (" " + " ".join(safe_attrs)) if safe_attrs else ""
        self.out.append(f"<{t}{attr_str}>")

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in _DROP_CONTENT_TAGS:
            if self._drop_depth > 0:
                self._drop_depth -= 1
            return
        if self._drop_depth or t not in _ALLOWED_TAGS or t in _VOID_TAGS:
            return
        self.out.append(f"</{t}>")

    def handle_data(self, data: str) -> None:
        if not self._drop_depth:
            self.out.append(html.escape(data, quote=False))

    def handle_entityref(self, name: str) -> None:
        if not self._drop_depth:
            self.out.append(f"&{name};")

    def handle_charref(self, name: str) -> None:
        if not self._drop_depth:
            self.out.append(f"&#{name};")


def sanitize_demand_letter_html(raw_html: str) -> str:
    """Strip unsafe tags and attributes from LLM-generated demand letter HTML."""
    if not raw_html:
        return ""
    parser = _LetterSanitizer()
    parser.feed(raw_html)
    parser.close()
    return "".join(parser.out)


def run_advocate_agent(move_in_record: dict, move_out_record: dict) -> dict:
    if not move_in_record or not move_out_record:
        raise ValueError("move_in_record and move_out_record are required")

    clean_in = _sanitize_record(move_in_record)
    clean_out = _sanitize_record(move_out_record)

    prompt = (
        "Move-in record:\n"
        f"{json.dumps(clean_in, ensure_ascii=False)}\n\n"
        "Move-out record:\n"
        f"{json.dumps(clean_out, ensure_ascii=False)}\n"
    )

    try:
        data = run_agent(_ADVOCATE_AGENT, prompt, "advocate_output")
    except Exception as exc:  # pragma: no cover
        logger.exception("advocate_agent run failed")
        raise

    if isinstance(data, dict):
        result = data
    elif hasattr(data, "model_dump"):
        result = data.model_dump()
    else:
        result = json.loads(data)
    humanized = humanize_output(result)
    if isinstance(humanized, dict) and isinstance(humanized.get("demand_letter_html"), str):
        humanized["demand_letter_html"] = sanitize_demand_letter_html(humanized["demand_letter_html"])
    return humanized
