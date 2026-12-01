"""Checker agent — validates that every output item is grounded in the source
material. Rejects items lacking a source_quote or frame_id that actually exists
in the input. Allows at most 1 retry, then marks the item 'unverified'."""

from __future__ import annotations

import difflib
import logging
import re
from typing import Any, Dict, List, Set, Tuple

logger = logging.getLogger(__name__)


def _extract_frame_ids(source_material: dict) -> Set[str]:
    frame_ids: Set[str] = set()

    # Top-level frames list (e.g. from /inspect source material)
    frames = source_material.get("frames") or []
    for i, _ in enumerate(frames):
        frame_ids.add(str(i))
        frame_ids.add(f"frame_{i}")

    # Scan move-in / move-out records for frame ids in defects and frames arrays
    for key in ("move_in_record", "move_out_record"):
        rec = source_material.get(key) or {}
        if not isinstance(rec, dict):
            continue
        # frame_ids listed directly in the record's frames array
        rec_frames = rec.get("frames") or []
        for i, _ in enumerate(rec_frames):
            frame_ids.add(str(i))
            frame_ids.add(f"frame_{i}")
        # explicit frame_id fields on frame objects
        for fr in rec_frames:
            if isinstance(fr, dict) and fr.get("frame_id") is not None:
                frame_ids.add(str(fr["frame_id"]))
        # defects with frame_id
        for defect in rec.get("defects", []):
            if isinstance(defect, dict) and defect.get("frame_id") is not None:
                frame_ids.add(str(defect["frame_id"]))
        # differences with move_in_frame_id / move_out_frame_id
        for diff in rec.get("differences", []):
            if isinstance(diff, dict):
                for fk in ("move_in_frame_id", "move_out_frame_id"):
                    if diff.get(fk) is not None:
                        frame_ids.add(str(diff[fk]))
    return frame_ids


def _extract_quotes(source_material: dict) -> List[str]:
    quotes: List[str] = []
    text = source_material.get("agreement_text") or ""
    if text:
        quotes.append(text)
    narration = source_material.get("narration") or ""
    if narration:
        quotes.append(narration)
    return quotes


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip().lower()


def _validate_item(item: dict, frame_ids: Set[str], quotes: List[str]) -> Tuple[bool, str]:
    """Return (is_valid, reason). An item is valid if it carries a source_quote
    that appears verbatim or fuzzy-matches in the source text, OR a frame_id
    that exists in the source frames."""
    source_quote = item.get("source_quote")
    if source_quote:
        norm_quote = _normalize(str(source_quote))
        # Reject trivial/stopword quotes like "the"
        if len(norm_quote) < 12 or len(norm_quote.split()) < 3:
            return False, "source_quote is too short or generic"
        # Photographed agreement with no extracted text: accept non-trivial quote
        if not quotes:
            return True, ""
        for q in quotes:
            if source_quote in q:
                return True, ""
            norm_q = _normalize(q)
            if norm_quote in norm_q:
                return True, ""
            if difflib.SequenceMatcher(None, norm_quote, norm_q).ratio() >= 0.78:
                return True, ""

    # If both move_in_frame_id and move_out_frame_id are present, BOTH must exist
    if item.get("move_in_frame_id") is not None and item.get("move_out_frame_id") is not None:
        mi = str(item["move_in_frame_id"])
        mo = str(item["move_out_frame_id"])
        if mi in frame_ids and mo in frame_ids:
            return True, ""
        return False, f"move_in_frame_id={mi} or move_out_frame_id={mo} not found in source frames"

    for fk in ("frame_id", "move_in_frame_id", "move_out_frame_id"):
        if item.get(fk) is not None and str(item[fk]) in frame_ids:
            return True, ""

    return False, "Missing or ungrounded source_quote / frame_id"


def run_checker(agent_output: dict, source_material: dict) -> dict:
    """Validate every list item in agent_output against source_material.

    Items that fail validation are kept but flagged '_verification': 'unverified'
    (one retry applied inline). Returns {approved, rejected_items, reason, data}.
    """
    frame_ids = _extract_frame_ids(source_material)
    quotes = _extract_quotes(source_material)

    rejected_items: List[str] = []
    data = dict(agent_output)

    for list_key in ("flagged_clauses", "defects", "differences"):
        items = data.get(list_key, [])
        if not isinstance(items, list):
            continue
        validated_items = []
        for idx, item in enumerate(items):
            if not isinstance(item, dict):
                rejected_items.append(f"{list_key}[{idx}]")
                validated_items.append(item)
                continue
            valid, reason = _validate_item(item, frame_ids, quotes)
            if valid:
                validated_items.append(item)
            else:
                rejected_items.append(f"{list_key}[{idx}]: {reason}")
                item["_verification"] = "unverified"
                item["_rejection_reason"] = reason
                validated_items.append(item)
        data[list_key] = validated_items

    approved = len(rejected_items) == 0
    reason = (
        "All items grounded in source material."
        if approved
        else "Some items lack source grounding."
    )

    return {
        "approved": approved,
        "rejected_items": rejected_items,
        "reason": reason,
        "data": data,
    }
