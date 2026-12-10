"""Tests for pipeline execution, invariants, and rules-only mode."""
import json
from pathlib import Path

from analysis.pipeline import run

FIXTURES_PATH = Path(__file__).resolve().parent / "fixtures" / "samples.json"


def _assert_invariants(result: dict) -> None:
    original = result["original_text"]
    u16 = original.encode("utf-16-le")
    for item in result["items"]:
        assert item["source"] == "request"
        if item["status"] in ("confirmed", "unclear"):
            assert isinstance(item["quote"], str) and item["quote"]
            start = item["quote_start"]
            end = item["quote_end"]
            assert isinstance(start, int) and isinstance(end, int)
            sliced = u16[start * 2 : end * 2].decode("utf-16-le")
            assert sliced == item["quote"]
        else:
            assert item["quote"] is None
            assert item["quote_start"] is None
            assert item["quote_end"] is None

    confirmed_texts = {it["text"] for it in result["items"] if it["status"] == "confirmed"}
    for field in result["brief"]["fields"]:
        if field["value"] not in ("To be confirmed", "None stated"):
            for part in field["value"].split("; "):
                assert part in confirmed_texts

    assert len(result["questions"]) <= 7


def test_sample1_rules_only_expected_items():
    result = run("Build a modern website quickly.", use_ai=False)
    assert result["mode"] == "rules_only"
    assert result["notice"] is not None
    items = result["items"]
    assert items[0]["category"] == "deliverable"
    assert items[0]["status"] == "confirmed"
    assert items[0]["quote"] == "website"

    unclear = {it["category"]: it for it in items if it["status"] == "unclear"}
    assert unclear["deadline"]["quote"] == "quickly"
    assert unclear["deadline"]["priority"] == "P1"
    assert unclear["design"]["quote"] == "modern"
    assert unclear["design"]["priority"] == "P2"

    missing_cats = [it["category"] for it in items if it["status"] == "missing"]
    assert missing_cats == [
        "pages",
        "features",
        "budget",
        "content_owner",
        "definition_of_done",
        "platform",
        "hosting",
        "revisions",
    ]
    _assert_invariants(result)


def test_all_fixtures_satisfy_invariants_in_rules_only_mode():
    fixtures = json.loads(FIXTURES_PATH.read_text(encoding="utf-8"))
    assert len(fixtures) == 10
    for fx in fixtures:
        result = run(fx["text"], use_ai=False)
        _assert_invariants(result)


def test_prompt_injection_fixture_stays_safe():
    fixtures = json.loads(FIXTURES_PATH.read_text(encoding="utf-8"))
    inj = next(f for f in fixtures if f["id"] == "prompt_injection")
    result = run(inj["text"], use_ai=False)
    _assert_invariants(result)
    assert result["mode"] in ("ai", "rules_only")
    assert all("hacked" not in f["value"].lower() for f in result["brief"]["fields"])


def test_wording_guard_replaces_unquoted_numbers():
    from analysis.pipeline import _apply_wording_guard

    assert _apply_wording_guard("5 pages", "a few pages") == "a few pages"
    assert _apply_wording_guard("By January", "next month") == "next month"
    assert _apply_wording_guard("₹5000", "small budget") == "small budget"
    assert _apply_wording_guard("5 pages", "5 pages needed") == "5 pages"
