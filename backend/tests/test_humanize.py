"""Tests for agents/humanize.py. Run: python test_humanize.py  (or pytest)."""

from agents.humanize import (
    facts_preserved,
    humanize_output,
    humanize_text,
    is_mostly_urdu,
    needs_rewrite,
    scan,
)

URDU = "کرایہ ہر مہینے 50,000 روپے ہے — اور ڈپازٹ 100,000 روپے ہے۔"


def test_em_dash_english_becomes_comma():
    out, info = humanize_text("The landlord may raise rent \u2014 at any time \u2014 without notice.")
    assert "\u2014" not in out
    assert "dashes" in info["changes"]


def test_em_dash_urdu_uses_urdu_punctuation():
    out, _ = humanize_text(URDU)  # two full clauses: becomes two sentences
    assert "\u2014" not in out and out.count("\u06d4") == 2
    assert "50,000" in out and "100,000" in out
    short, _ = humanize_text("مالک مکان \u2014 بغیر نوٹس کے \u2014 کرایہ بڑھا سکتا ہے۔")
    assert "\u060c" in short and "\u2014" not in short


def test_em_dash_between_full_clauses_becomes_period_not_comma_splice():
    out, _ = humanize_text("This clause is a crucial risk \u2014 the landlord can raise rent with no limit.")
    assert out == "This clause is a crucial risk. The landlord can raise rent with no limit."


def test_boilerplate_sentences_removed():
    text = "Great question! The deposit is PKR 100,000. I hope this helps. Feel free to reach out."
    out, _ = humanize_text(text)
    assert out == "The deposit is PKR 100,000."


def test_lead_in_removed_and_recapitalized():
    out, _ = humanize_text("Rent is 50,000. Additionally, the deposit is 100,000.")
    assert out == "Rent is 50,000. The deposit is 100,000."


def test_lead_in_mid_sentence_keeps_lowercase():
    out, _ = humanize_text("Also, it is important to note that the deposit is refundable.")
    assert out == "Also, the deposit is refundable."


def test_filler_swaps_keep_case():
    out, _ = humanize_text("In order to leave, the tenant must give notice due to the fact that the term ends.")
    assert out == "To leave, the tenant must give notice because the term ends."


def test_artifacts_and_markdown_stripped():
    out, _ = humanize_text("**Deposit** is refundable.:contentReference[oaicite:0]{index=0} See https://x.pk?utm_source=chatgpt.com")
    assert "oaicite" not in out and "utm_source" not in out and "**" not in out


def test_curly_quotes_normalized_in_english_only():
    en, _ = humanize_text("The clause says \u201cat any time\u201d.")
    assert en == 'The clause says "at any time".'
    ur, _ = humanize_text("شق کہتی ہے \u201cکسی بھی وقت\u201d۔")
    assert "\u201c" in ur  # Urdu text keeps its own quote marks


def test_html_tags_and_attributes_untouched():
    html = '<div dir="rtl" lang="ur"><p>کرایہ 50,000 \u2014 ہے۔</p><p>Great question! Pay by [date].</p></div>'
    out, _ = humanize_text(html, html=True)
    assert '<div dir="rtl" lang="ur">' in out and "</div>" in out
    assert "\u2014" not in out and "Great question" not in out and "[date]" in out


def test_scan_flags_english_tells_and_skips_urdu():
    rep = scan("This robust, seamless clause underscores a pivotal risk, highlighting the danger. It is not just unfair, it is illegal.")
    assert {"robust", "seamless", "pivotal"} <= set(rep["wordlist"])
    assert rep["participial_tail"] and rep["not_but"]
    assert needs_rewrite(rep)
    assert "skipped" in scan(URDU) and not needs_rewrite(scan(URDU))


def test_is_mostly_urdu():
    assert is_mostly_urdu(URDU)
    assert not is_mostly_urdu("Rent is 50,000 per month.")


def test_fact_guard_rejects_changed_numbers_and_missing_placeholders():
    before = "Return PKR 100,000 by [date]."
    assert facts_preserved(before, "Please return PKR 100000 by [date].")  # same number, comma dropped
    assert not facts_preserved(before, "Return PKR 10,000 by [date].")
    assert not facts_preserved(before, "Return PKR 100,000 by Friday.")
    assert not facts_preserved(before, "")


def test_output_walk_touches_only_prose_fields():
    quote = "The landlord may increase rent at any time \u2014 without notice."
    data = {
        "rent": 50000.0,
        "urdu_explanation": URDU,
        "flagged_clauses": [
            {
                "clause_type": "rent_increase",
                "source_quote": quote,
                "concern": "Additionally, the landlord can raise rent \u2014 with no limit.",
                "urdu_explanation": URDU,
            }
        ],
        "defects": [{"type": "cracked_tile", "location": "north wall \u2014 knee height", "frame_id": "frame_0"}],
    }
    out = humanize_output(data)
    clause = out["flagged_clauses"][0]
    assert clause["source_quote"] == quote            # verbatim quote must survive for the checker
    assert clause["clause_type"] == "rent_increase"
    assert "\u2014" not in clause["concern"] and clause["concern"].startswith("The landlord")
    assert out["defects"][0]["frame_id"] == "frame_0"
    assert "\u2014" not in out["defects"][0]["location"]
    assert out["rent"] == 50000.0


def test_kill_switch(monkeypatch=None):
    import os

    os.environ["HUMANIZE"] = "0"
    try:
        data = {"concern": "Great question! Fine."}
        assert humanize_output(data)["concern"] == "Great question! Fine."
    finally:
        os.environ.pop("HUMANIZE", None)


def test_prompt_blocks_have_no_curly_braces():
    # ADK treats {name} in an instruction as a session-state placeholder.
    from agents import humanize as h

    for block in (h.COMMON_RULES, h.URDU_RULES, h.LETTER_RULES, h.INSPECTOR_RULES):
        assert "{" not in block and "}" not in block


def test_llm_pass_applies_good_rewrite_and_rejects_bad_one():
    from agents import humanize as h

    original = "The clause is robust and seamless, ensuring the landlord pays PKR 100,000 by [date]."
    real = h._llm_rewrite
    try:
        h._llm_rewrite = lambda text, report: "The landlord must pay PKR 100,000 by [date]."
        out, info = h.humanize_text(original, llm_pass=True)
        assert info["llm_rewrite"] == "applied" and out == "The landlord must pay PKR 100,000 by [date]."

        h._llm_rewrite = lambda text, report: "The landlord must pay PKR 10,000 by [date]."
        out, info = h.humanize_text(original, llm_pass=True)
        assert info["llm_rewrite"] == "rejected" and "100,000" in out  # wrong number: original kept

        h._llm_rewrite = lambda text, report: None  # model call failed
        out, info = h.humanize_text(original, llm_pass=True)
        assert info["llm_rewrite"] == "rejected" and out == original
    finally:
        h._llm_rewrite = real


if __name__ == "__main__":
    tests = [v for k, v in sorted(globals().items()) if k.startswith("test_")]
    for t in tests:
        t()
        print("ok  ", t.__name__)
    print(f"\n{len(tests)} passed")
