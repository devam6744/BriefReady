"""Tests for pipeline execution, AI integration, invariants, and rules-only mode."""
import json
from pathlib import Path
from types import SimpleNamespace

import pytest

from analysis import llm
from analysis.pipeline import RULES_ONLY_NOTICE, run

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


def test_sample1_ai_mode_matches_section7_spec(monkeypatch):
    def fake_extract(_text):
        return (
            [
                {
                    "category": "deliverable",
                    "text": "Website",
                    "status": "confirmed",
                    "quote": "Build a modern website",
                    "reason": "",
                },
                {
                    "category": "deadline",
                    "text": "quickly",
                    "status": "unclear",
                    "quote": "quickly",
                    "reason": "'quickly' does not give a date.",
                },
                {
                    "category": "design",
                    "text": "modern",
                    "status": "unclear",
                    "quote": "modern",
                    "reason": "'modern' does not say what style or reference to follow.",
                },
            ],
            "gemini-3.5-flash-lite",
        )

    monkeypatch.setattr(llm, "extract", fake_extract)
    result = run("Build a modern website quickly.", use_ai=True)
    assert result["mode"] == "ai"
    assert result["notice"] is None
    assert result["meta"]["model"] == "gemini-3.5-flash-lite"
    assert result["meta"]["rejected_quotes"] == 0

    by_id = {it["id"]: it for it in result["items"]}
    assert by_id["i1"]["category"] == "deliverable"
    assert by_id["i1"]["status"] == "confirmed"
    assert by_id["i1"]["text"] == "Website"
    assert (by_id["i1"]["quote_start"], by_id["i1"]["quote_end"]) == (0, 22)

    assert by_id["i2"]["category"] == "deadline"
    assert by_id["i2"]["status"] == "unclear"
    assert (by_id["i2"]["quote_start"], by_id["i2"]["quote_end"]) == (23, 30)
    assert by_id["i2"]["priority"] == "P1"

    assert by_id["i3"]["category"] == "design"
    assert by_id["i3"]["status"] == "unclear"
    assert (by_id["i3"]["quote_start"], by_id["i3"]["quote_end"]) == (8, 14)
    assert by_id["i3"]["priority"] == "P2"

    missing_cats = [it["category"] for it in result["items"] if it["status"] == "missing"]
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
    assert len(result["questions"]) == 7
    _assert_invariants(result)


def test_ai_fake_quote_is_rejected_and_counted(monkeypatch):
    def fake_extract(_text):
        return (
            [
                {
                    "category": "deliverable",
                    "text": "Website",
                    "status": "confirmed",
                    "quote": "website",
                    "reason": "",
                },
                {
                    "category": "budget",
                    "text": "$5000",
                    "status": "confirmed",
                    "quote": "hallucinated budget $5000",
                    "reason": "",
                },
                {
                    "category": "deadline",
                    "text": "fast",
                    "status": "unclear",
                    "quote": "Build ... quickly",
                    "reason": "vague",
                },
            ],
            "gemini-3.5-flash-lite",
        )

    monkeypatch.setattr(llm, "extract", fake_extract)
    result = run("Build a modern website quickly.", use_ai=True)
    assert result["mode"] == "ai"
    assert result["meta"]["rejected_quotes"] == 2
    assert all(it["quote"] != "hallucinated budget $5000" for it in result["items"])
    _assert_invariants(result)


def test_ai_unavailable_falls_back_to_rules_only(monkeypatch):
    def failing_extract(_text):
        raise llm.AIUnavailable("rate_limited")

    monkeypatch.setattr(llm, "extract", failing_extract)
    result = run("Build a modern website quickly.", use_ai=True)
    assert result["mode"] == "rules_only"
    assert result["notice"] == RULES_ONLY_NOTICE
    assert result["meta"]["model"] is None
    _assert_invariants(result)


def test_all_fixtures_satisfy_invariants_in_mocked_ai_mode(monkeypatch):
    def fake_extract(text):
        snippet = text[:12].strip()
        return (
            [
                {
                    "category": "other",
                    "text": snippet,
                    "status": "confirmed",
                    "quote": snippet,
                    "reason": "",
                },
                {
                    "category": "budget",
                    "text": "$999",
                    "status": "confirmed",
                    "quote": "nonexistent fake quote",
                    "reason": "",
                },
            ],
            "gemini-3.5-flash-lite",
        )

    monkeypatch.setattr(llm, "extract", fake_extract)
    fixtures = json.loads(FIXTURES_PATH.read_text(encoding="utf-8"))
    for fx in fixtures:
        result = run(fx["text"], use_ai=True)
        assert result["mode"] == "ai"
        assert result["meta"]["rejected_quotes"] == 1
        _assert_invariants(result)


def _mock_gemini_response(status_code: int, payload: dict | None = None, text_body: str = ""):
    def _json():
        if payload is not None:
            return payload
        raise ValueError("invalid json")

    return SimpleNamespace(status_code=status_code, json=_json, text=text_body)


def test_llm_not_configured_raises(settings):
    settings.GEMINI_API_KEY = ""
    llm._reset_daily_counter()
    with pytest.raises(llm.AIUnavailable) as exc_info:
        llm.extract("Build a modern website quickly.")
    assert exc_info.value.reason == "not_configured"


def test_llm_daily_cap_enforced(settings, monkeypatch):
    settings.GEMINI_API_KEY = "test-key"
    settings.GEMINI_MODEL = "gemini-3.5-flash-lite"
    settings.GEMINI_FALLBACK_MODEL = ""
    settings.AI_DAILY_CAP = 1
    llm._reset_daily_counter()

    calls = 0

    def fake_post(url, headers=None, json=None, timeout=None):
        nonlocal calls
        calls += 1
        return _mock_gemini_response(
            200,
            {
                "candidates": [
                    {
                        "finishReason": "STOP",
                        "content": {
                            "parts": [{"text": '{"items": []}'}]
                        },
                    }
                ]
            },
        )

    monkeypatch.setattr(llm.requests, "post", fake_post)
    items, model = llm.extract("Build a modern website quickly.")
    assert items == []
    assert model == "gemini-3.5-flash-lite"
    assert calls == 1

    with pytest.raises(llm.AIUnavailable) as exc_info:
        llm.extract("Build a modern website quickly.")
    assert exc_info.value.reason == "cap"
    assert calls == 1


def test_llm_retries_once_on_5xx_and_invalid_output(settings, monkeypatch):
    settings.GEMINI_API_KEY = "test-key"
    settings.GEMINI_MODEL = "gemini-3.5-flash-lite"
    settings.GEMINI_FALLBACK_MODEL = ""
    settings.AI_DAILY_CAP = 10
    llm._reset_daily_counter()

    responses = [
        _mock_gemini_response(503, {"error": "unavailable"}),
        _mock_gemini_response(
            200,
            {
                "candidates": [
                    {
                        "finishReason": "STOP",
                        "content": {
                            "parts": [
                                {
                                    "text": '```json\n{"items":[{"category":"deliverable","text":"Website","status":"confirmed","quote":"website","reason":""}]}\n```'
                                }
                            ]
                        },
                    }
                ]
            },
        ),
    ]

    captured = {}

    def fake_post(url, headers=None, json=None, timeout=None):
        captured["headers"] = headers
        captured["body"] = json
        return responses.pop(0)

    monkeypatch.setattr(llm.requests, "post", fake_post)
    items, model = llm.extract("Build a modern website quickly.")
    assert len(items) == 1
    assert model == "gemini-3.5-flash-lite"
    assert responses == []
    assert captured["headers"]["x-goog-api-key"] == "test-key"
    user_text = captured["body"]["contents"][0]["parts"][0]["text"]
    assert "<<<REQ_" in user_text and "<<<END_" in user_text


def test_llm_max_tokens_retried_and_fallback_on_429(settings, monkeypatch):
    settings.GEMINI_API_KEY = "test-key"
    settings.GEMINI_MODEL = "primary-model"
    settings.GEMINI_FALLBACK_MODEL = "fallback-model"
    settings.AI_DAILY_CAP = 10
    llm._reset_daily_counter()

    called_urls = []

    def fake_post(url, headers=None, json=None, timeout=None):
        called_urls.append(url)
        if "primary-model" in url:
            return _mock_gemini_response(429, {"error": "quota"})
        if len(called_urls) == 2:
            return _mock_gemini_response(
                200,
                {
                    "candidates": [
                        {"finishReason": "MAX_TOKENS", "content": {"parts": [{"text": '{"items": ['}]}}
                    ]
                },
            )
        return _mock_gemini_response(
            200,
            {
                "candidates": [
                    {
                        "finishReason": "STOP",
                        "content": {"parts": [{"text": '{"items": []}'}]},
                    }
                ]
            },
        )

    monkeypatch.setattr(llm.requests, "post", fake_post)
    items, model = llm.extract("Build a modern website quickly.")
    assert items == []
    assert model == "fallback-model"
    assert sum("primary-model" in u for u in called_urls) == 1
    assert sum("fallback-model" in u for u in called_urls) == 2


def test_pipeline_emits_conflicts_and_unused_lines():
    text = (
        "Build a website. Budget is ₹25,000. "
        "Also include Hindi invoice PDF exports later. "
        "Actually budget is ₹40,000."
    )
    result = run(text, use_ai=False)
    _assert_invariants(result)
    assert len(result["conflicts"]) == 1
    assert result["conflicts"][0]["category"] == "budget"

    by_id = {f["id"]: f for f in result["brief"]["fields"]}
    assert by_id["budget"]["value"] == "To be confirmed"
    assert by_id["budget"]["status"] == "unclear"

    unused_texts = [u["text"] for u in result["unused_lines"]]
    assert "Also include Hindi invoice PDF exports later." in unused_texts

