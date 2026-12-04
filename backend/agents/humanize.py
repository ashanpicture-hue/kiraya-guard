"""Humanizing layer for the Kiraya Guard agents.

Two jobs:

1. Style blocks (COMMON_RULES, URDU_RULES, LETTER_RULES, INSPECTOR_RULES) that go
   into each agent's instruction, so the model writes plainly in the first place.
2. humanize_output(), a deterministic cleanup and scan that runs on the prose
   fields after generation. An optional LLM rewrite (HUMANIZE_LLM_PASS=1) fixes
   what the scan flags, guarded so no number, placeholder or HTML tag can change.

Things this module never touches: source_quote, frame ids, timestamps, labels.
The checker agent compares source_quote verbatim, so it has to survive as is.

Env switches:
    HUMANIZE=0            skip everything (handy for before/after demos)
    HUMANIZE_LLM_PASS=1   rewrite flagged English fields with one extra Gemini call
    HUMANIZE_DEBUG=1      attach a "_humanize" report to the returned data

Basis: the humanize, humanizer and humanize-ai-writing skills. Their measured
base rates are English only, so for Urdu text we apply the principles (plain,
concrete, no filler, no boilerplate) through the prompt, not the metrics.
"""

from __future__ import annotations

import logging
import os
import re
from collections import Counter
from typing import Any, Dict, List, Optional, Tuple

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# 1. Prompt blocks
# NOTE: ADK treats {name} inside an instruction as a session-state placeholder.
# Keep curly braces out of every string below.
# ---------------------------------------------------------------------------

COMMON_RULES = """
WRITING RULES for every sentence you write for a human reader:
- Say the concrete thing: the amount, the date, the clause, the room. Never lean on
  vague authority such as "experts say" or "it is generally accepted".
- Start with the content. No greeting, no "I hope this helps", no offer of more help,
  no closing summary, no legal disclaimer inside the text. The app shows its own.
- Use plain verbs. Write "is", "has", "can" instead of "serves as", "represents",
  "functions as".
- Do not pad with significance or hype ("crucial", "pivotal", "it is important to
  note"), and do not chain transitions (moreover, furthermore, additionally).
- No "not just X but Y" framing. No trailing "-ing" clause that adds no fact
  (", ensuring...", ", highlighting...").
- Lists have as many items as the facts need, not always three.
- Vary sentence length. A short sentence next to a longer one is fine. No em dashes.
- State what you know plainly. If something is unknown, say what is missing once.
  Never invent facts, quotes, laws, section numbers or dates.
""".strip()

URDU_RULES = """
URDU RULES for urdu_explanation fields:
- Write everyday spoken Urdu, the way an educated relative would explain a paper to
  you at the kitchen table. Avoid the bookish, Persian-heavy register of editorials
  and court orders.
- Short sentences, one idea each. Use a longer sentence only when a reason needs it.
- Keep English words people really use for documents (advance, notice, agreement)
  if the document itself uses them. Do not force rare Urdu legal vocabulary.
- Copy numbers, amounts and dates exactly as in the source.
- For each clause, go in this order: what it says, what it means for the tenant's
  money or home, what the tenant can do about it.
- No flowery openings, no stacked honorifics, no proverbs, no poetry.
- Plain text only: no HTML, no markdown, no emoji.
""".strip()

LETTER_RULES = """
DEMAND LETTER RULES for demand_letter_html:
- Formal but plain Urdu. It is a letter from a tenant to a landlord, not a speech.
- Wrap the letter in one div with dir="rtl" lang="ur". Use only p, ul, li, strong.
- Open with the facts from the records: what was rented, the dates, the deposit
  amount. Anything the records do not contain (names, address, date, amounts,
  number of days) becomes a square-bracket placeholder such as [تاریخ]. Never invent it.
- State each difference in one sentence and cite the frame ids as evidence.
  Say plainly that normal wear is not a reason to deduct from the deposit.
- Make one clear request: return the deposit by [date]. Do not cite laws, sections
  or court names. If a legal reference is needed, leave a [legal reference] placeholder.
- No "I hope this finds you well", no stacked thanks, no closing summary. End with
  the request and the signature block.
""".strip()

INSPECTOR_RULES = """
LOCATION WORDING: describe each location the way you would tell a person where to
look: "north wall, left of the window, about knee height". Be specific, not
generic. Keep judgement words out of the text, the severity field carries it.
""".strip()

# ---------------------------------------------------------------------------
# 2. Which fields get cleaned
# ---------------------------------------------------------------------------

PROSE_FIELDS = frozenset({"urdu_explanation", "concern", "demand_letter_html", "location"})
HTML_FIELDS = frozenset({"demand_letter_html"})

_SCRIPT_RE = re.compile(r"[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]")
_TAG_RE = re.compile(r"(<[^>]*>)")


def is_mostly_urdu(text: str) -> bool:
    """True when most letters (ignoring HTML tags) are Arabic-script."""
    letters = [c for c in _TAG_RE.sub(" ", text) if c.isalpha()]
    if not letters:
        return False
    return sum(1 for c in letters if _SCRIPT_RE.match(c)) / len(letters) > 0.4


# ---------------------------------------------------------------------------
# 3. Deterministic cleanup
# ---------------------------------------------------------------------------

_ARTIFACTS = [
    re.compile(r":?contentReference\[oaicite:\d+\]\{[^}]*\}"),
    re.compile(r"\boai_?citation:[^\s)\]]*"),
    re.compile(r"\bturn\d+(?:search|view|news)\d+\b"),
    re.compile(r"[?&]utm_source=[^&\s\"')]*"),
]

_BOILERPLATE = re.compile(
    r"(?:(?<=[.!?]\s)|^)"
    r"(?:great question|i hope this (?:letter |email |message )?(?:helps|finds you well)"
    r"|(?:please )?feel free to (?:reach out|contact)"
    r"|(?:please )?(?:do not|don't) hesitate to"
    r"|let me know if you(?:'d| would) like"
    r"|i'?d be happy to help|as an ai)"
    r"[^.!?\n]*[.!?]?\s*",
    re.IGNORECASE | re.MULTILINE,
)

# Phrases dropped outright. The next character is captured so we can fix its case.
_DROP_PHRASES = [
    re.compile(r"(?:additionally|moreover|furthermore|notably|importantly),\s+(?P<next>\w)", re.I),
    re.compile(
        r"(?:it(?:'s| is) (?:important|worth) (?:to note|noting) that"
        r"|it should be noted that)\s+(?P<next>\w)",
        re.I,
    ),
]

_SWAPS = [
    (re.compile(r"\bin order to\b", re.I), "to"),
    (re.compile(r"\bdue to the fact that\b", re.I), "because"),
    (re.compile(r"\bat this point in time\b", re.I), "now"),
    (re.compile(r"\bin the event that\b", re.I), "if"),
    (re.compile(r"\b(?:has|have) the ability to\b", re.I), "can"),
    (re.compile(r"\butili[sz]es\b", re.I), "uses"),
    (re.compile(r"\butili[sz]ed\b", re.I), "used"),
    (re.compile(r"\butili[sz]ing\b", re.I), "using"),
    (re.compile(r"\butili[sz]e\b", re.I), "use"),
]

_DASHES = re.compile(r"\s*[\u2014\u2015]\s*|\s+--\s+|\s+\u2013\s+")


def _match_case(src: str, repl: str) -> str:
    return repl[:1].upper() + repl[1:] if src[:1].isupper() else repl


def _strip_artifacts(s: str) -> str:
    for pat in _ARTIFACTS:
        s = pat.sub("", s)
    return s


def _strip_markdown(s: str) -> str:
    return s.replace("**", "").replace("__", "")


def _drop_boilerplate(s: str) -> str:
    return _BOILERPLATE.sub("", s)


def _drop_lead_ins(s: str) -> str:
    original = s

    def make(pat):
        def repl(m):
            before = original[: m.start()].rstrip()
            at_sentence_start = (not before) or before[-1] in ".!?"
            nxt = m.group("next")
            return nxt.upper() if at_sentence_start else nxt

        return repl

    for pat in _DROP_PHRASES:
        s = pat.sub(make(pat), s)
    return s


def _swap_filler(s: str) -> str:
    for pat, repl in _SWAPS:
        s = pat.sub(lambda m, r=repl: _match_case(m.group(0), r), s)
    return s


def _fix_dashes(s: str, urdu: bool) -> str:
    """Replace dashes. A period when both sides are full clauses (4+ words each),
    otherwise a comma, so a joined pair of clauses does not turn into a comma splice."""
    comma = "\u060c " if urdu else ", "
    stop = "\u06d4 " if urdu else ". "
    pieces: List[str] = []
    last = 0
    for m in _DASHES.finditer(s):
        left = re.split(r"[.!?\u06d4]\s*", s[: m.start()])[-1]
        right = re.split(r"[.!?\u06d4]|[\u2014\u2015]|\s--\s", s[m.end():])[0]
        pieces.append(s[last : m.start()])
        if len(left.split()) >= 4 and len(right.split()) >= 4:
            pieces.append(stop)
            last = m.end()
            if not urdu and last < len(s):
                pieces.append(s[last].upper())
                last += 1
        else:
            pieces.append(comma)
            last = m.end()
    pieces.append(s[last:])
    return "".join(pieces)


def _tidy_spacing(s: str) -> str:
    s = re.sub(r"[ \t]{2,}", " ", s)
    s = re.sub(r"\s+,", ",", s)
    s = re.sub(r",\s*([.!?])", r"\1", s)
    return s


def _normalize_quotes(s: str) -> str:
    return (
        s.replace("\u201c", '"').replace("\u201d", '"')
        .replace("\u2018", "'").replace("\u2019", "'")
    )


def _apply(text: str, fn, html: bool) -> str:
    """Run fn on the whole string, or only on the text nodes of an HTML string."""
    if not html:
        return fn(text)
    return "".join(p if _TAG_RE.fullmatch(p) else fn(p) for p in _TAG_RE.split(text))


def _clean(text: str, *, urdu: bool, html: bool) -> Tuple[str, List[str]]:
    steps = [
        ("artifacts", _strip_artifacts),
        ("markdown", _strip_markdown),
        ("boilerplate", _drop_boilerplate),
        ("lead_ins", _drop_lead_ins),
        ("filler", _swap_filler),
        ("dashes", lambda s: _fix_dashes(s, urdu)),
        ("spacing", _tidy_spacing),
    ]
    if not urdu:
        steps.append(("quotes", _normalize_quotes))

    changes: List[str] = []
    current = text
    for name, fn in steps:
        new = _apply(current, fn, html)
        if new != current:
            changes.append(name)
            current = new
    return current.strip(), changes


# ---------------------------------------------------------------------------
# 4. Scan (English only). Reports what cleanup cannot safely auto-fix.
# ---------------------------------------------------------------------------

_WORDLIST = (
    "delve", "tapestry", "testament", "underscore", "underscores", "pivotal",
    "intricate", "meticulous", "garner", "vibrant", "bolstered", "enduring",
    "interplay", "crucial", "exemplify", "renowned", "groundbreaking", "boasts",
    "nestled", "realm", "embark", "elevate", "unlock", "unleash", "harness",
    "robust", "seamless", "seamlessly", "holistic", "myriad", "plethora",
    "cornerstone", "beacon", "paradigm", "synergy", "foster", "multifaceted",
    "streamline", "empower", "resonate", "stands as", "serves as",
    "plays a vital role", "navigate the complexities",
)
_WORDLIST_RE = re.compile(r"\b(?:" + "|".join(re.escape(w) for w in _WORDLIST) + r")\b", re.I)
_PARTICIPIAL_TAIL = re.compile(
    r",\s+(?:ensuring|allowing|highlighting|underscoring|reflecting|showcasing"
    r"|enabling|fostering|contributing)\b[^.!?]*",
    re.I,
)
_NOT_BUT = re.compile(
    r"\bnot (?:just|only|merely|simply)\b[^.!?]{0,60}\b(?:but|it'?s|it is)\b"
    r"|\b(?:it'?s|it is|this is|this isn'?t) not\b[^.!?;,]{0,40}[,;]\s*(?:it'?s|it is)\b",
    re.I,
)


def scan(text: str) -> Dict[str, Any]:
    """List the English tells still present. Urdu text is skipped on purpose."""
    plain = _TAG_RE.sub(" ", text)
    if is_mostly_urdu(plain):
        return {"skipped": "non-English text: skill metrics are English-only"}
    return {
        "wordlist": [m.group(0).lower() for m in _WORDLIST_RE.finditer(plain)],
        "participial_tail": [m.group(0).strip() for m in _PARTICIPIAL_TAIL.finditer(plain)],
        "not_but": [m.group(0).strip() for m in _NOT_BUT.finditer(plain)],
        "em_dash": len(re.findall(r"[\u2014\u2015]", plain)),
    }


def needs_rewrite(report: Dict[str, Any]) -> bool:
    if "skipped" in report:
        return False
    return len(report["wordlist"]) >= 2 or bool(report["participial_tail"]) or bool(report["not_but"])


# ---------------------------------------------------------------------------
# 5. Optional LLM rewrite, with a fact guard
# ---------------------------------------------------------------------------

_INDIC_DIGITS = str.maketrans(
    "\u06f0\u06f1\u06f2\u06f3\u06f4\u06f5\u06f6\u06f7\u06f8\u06f9"
    "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669",
    "01234567890123456789",
)


def _signature(text: str) -> Tuple[Counter, Counter, Counter]:
    plain = _TAG_RE.sub(" ", text).translate(_INDIC_DIGITS)
    numbers = Counter(n.replace(",", "") for n in re.findall(r"\d[\d,]*(?:\.\d+)?", plain))
    placeholders = Counter(re.findall(r"\[[^\]]{1,60}\]", plain))
    tags = Counter(re.findall(r"</?\w+", text))
    return numbers, placeholders, tags


def facts_preserved(before: str, after: str) -> bool:
    """True only if numbers, [placeholders], HTML tags and script are unchanged."""
    if _signature(before) != _signature(after):
        return False
    if is_mostly_urdu(before) != is_mostly_urdu(after):
        return False
    if not before.strip():
        return False
    return 0.5 <= len(after) / max(len(before), 1) <= 1.6


_REWRITE_INSTRUCTION = (
    "You are a plain-language editor. Rewrite the text you are given so it reads like "
    "a careful person wrote it. Fix only the listed problems. Keep every number, date, "
    "amount, name, frame id, square-bracket placeholder and HTML tag exactly as is. "
    "Keep the language, the meaning and roughly the same length. Do not add facts, "
    "advice or disclaimers. Return only the rewritten text, nothing else.\n\n"
    + COMMON_RULES
)
_rewrite_agent = None


def _llm_rewrite(text: str, report: Dict[str, Any]) -> Optional[str]:
    global _rewrite_agent
    try:
        from google.adk.agents import LlmAgent
        from google.adk.models import Gemini

        from .runner_helper import run_agent

        if _rewrite_agent is None:
            _rewrite_agent = LlmAgent(
                name="humanize_rewriter",
                model=Gemini(model=os.getenv("HUMANIZE_MODEL") or os.getenv("GEMINI_MODEL", "gemini-2.5-flash")),
                instruction=_REWRITE_INSTRUCTION,
            )
        problems = {k: v for k, v in report.items() if v}
        out = run_agent(_rewrite_agent, f"Problems found: {problems}\n\nText:\n{text}", "humanize_rewrite")
        if isinstance(out, dict):
            out = out.get("raw_text") or ""
        return out.strip() or None
    except Exception:  # pragma: no cover - never let the polish step break a request
        logger.exception("humanize rewrite failed, keeping original text")
        return None


# ---------------------------------------------------------------------------
# 6. Public API
# ---------------------------------------------------------------------------

def humanize_text(text: str, *, html: bool = False, llm_pass: bool = False) -> Tuple[str, Dict[str, Any]]:
    urdu = is_mostly_urdu(_TAG_RE.sub(" ", text))
    cleaned, changes = _clean(text, urdu=urdu, html=html)
    remaining = scan(cleaned)
    llm_status = None

    if llm_pass and needs_rewrite(remaining):
        candidate = _llm_rewrite(cleaned, remaining)
        if candidate and facts_preserved(cleaned, candidate):
            cleaned, _ = _clean(candidate, urdu=False, html=html)
            remaining = scan(cleaned)
            llm_status = "applied"
        else:
            llm_status = "rejected"

    return cleaned, {"changes": changes, "remaining": remaining, "llm_rewrite": llm_status}


def humanize_output(data: Dict[str, Any]) -> Dict[str, Any]:
    """Clean every prose field in an agent's output dict, in place, and return it."""
    if os.getenv("HUMANIZE", "1") == "0":
        return data
    use_llm = os.getenv("HUMANIZE_LLM_PASS") == "1"
    report: List[Dict[str, Any]] = []

    def walk(node: Any, path: str) -> None:
        if isinstance(node, dict):
            for key, value in node.items():
                if key in PROSE_FIELDS and isinstance(value, str):
                    node[key], info = humanize_text(value, html=key in HTML_FIELDS, llm_pass=use_llm)
                    if info["changes"] or info["llm_rewrite"]:
                        report.append({"path": f"{path}.{key}".lstrip("."), **info})
                else:
                    walk(value, f"{path}.{key}")
        elif isinstance(node, list):
            for i, item in enumerate(node):
                walk(item, f"{path}[{i}]")

    walk(data, "")
    if report:
        logger.info("humanize: %s", report)
    if os.getenv("HUMANIZE_DEBUG") == "1":
        data["_humanize"] = report
    return data
