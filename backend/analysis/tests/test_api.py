"""API integration tests for health, analyze validation, response shape, and throttling."""
import pytest
from django.core.cache import cache
from rest_framework.test import APIClient


@pytest.fixture(autouse=True)
def clear_cache():
    cache.clear()
    yield
    cache.clear()


def test_health_endpoint():
    client = APIClient()
    resp = client.get("/api/health/")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert isinstance(data["ai_configured"], bool)
    assert data["version"] == "1.0"


def test_analyze_validation_errors():
    client = APIClient()
    for bad_payload in [{}, {"text": None}, {"text": 123}]:
        resp = client.post("/api/analyze/", bad_payload, format="json")
        assert resp.status_code == 400
        assert resp.json()["error"]["code"] == "invalid_input"

    short_resp = client.post("/api/analyze/", {"text": "too short"}, format="json")
    assert short_resp.status_code == 400
    assert short_resp.json()["error"]["code"] == "invalid_input"
    assert "at least 15 characters" in short_resp.json()["error"]["message"]

    long_resp = client.post("/api/analyze/", {"text": "a" * 5001}, format="json")
    assert long_resp.status_code == 400
    assert long_resp.json()["error"]["code"] == "invalid_input"
    assert "too long" in long_resp.json()["error"]["message"]


def test_analyze_success_shape(settings):
    settings.GEMINI_API_KEY = ""
    client = APIClient()
    resp = client.post(
        "/api/analyze/",
        {"text": "  Build a modern website quickly.\r\n"},
        format="json",
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["mode"] == "rules_only"
    assert data["original_text"] == "Build a modern website quickly."
    assert set(data.keys()) == {
        "mode",
        "notice",
        "original_text",
        "items",
        "brief",
        "checklist",
        "questions",
        "conflicts",
        "unused_lines",
        "meta",
    }
    assert data["meta"]["version"] == "1.0"
    assert data["notice"] is not None


def test_analyze_throttle_returns_429(settings, monkeypatch):
    settings.GEMINI_API_KEY = ""
    from analysis.throttles import AnalyzeThrottle

    monkeypatch.setattr(AnalyzeThrottle, "rate", "2/min", raising=False)
    client = APIClient()
    payload = {"text": "Build a modern website quickly."}
    assert client.post("/api/analyze/", payload, format="json").status_code == 200
    assert client.post("/api/analyze/", payload, format="json").status_code == 200
    blocked = client.post("/api/analyze/", payload, format="json")
    assert blocked.status_code == 429
    body = blocked.json()
    assert body["error"]["code"] == "rate_limited"
    assert isinstance(body["error"]["retry_after"], int)


def test_analyze_unexpected_exception_returns_500(monkeypatch):
    from analysis import views

    def boom(_text):
        raise RuntimeError("unexpected failure")

    monkeypatch.setattr(views, "run", boom)
    client = APIClient()
    resp = client.post(
        "/api/analyze/",
        {"text": "Build a modern website quickly."},
        format="json",
    )
    assert resp.status_code == 500
    assert resp.json() == {
        "error": {
            "code": "server_error",
            "message": "Something went wrong. Please try again.",
        }
    }


def test_all_fixtures_accepted_by_api(settings):
    import json
    from pathlib import Path

    settings.GEMINI_API_KEY = ""
    fixtures_path = Path(__file__).resolve().parent / "fixtures" / "samples.json"
    fixtures = json.loads(fixtures_path.read_text(encoding="utf-8"))
    client = APIClient()

    for fx in fixtures:
        resp = client.post("/api/analyze/", {"text": fx["text"]}, format="json")
        assert resp.status_code == 200, f"{fx['id']} failed with {resp.status_code}"
        assert resp.json()["mode"] == "rules_only"


def test_analyze_reply_endpoint_validation_shape_and_throttle(settings, monkeypatch):
    settings.GEMINI_API_KEY = ""
    from analysis.throttles import AnalyzeThrottle

    client = APIClient()
    bad_short = client.post(
        "/api/analyze-reply/",
        {"original_text": "Build a modern website quickly.", "current_items": [], "reply_text": "ok"},
        format="json",
    )
    assert bad_short.status_code == 400
    assert bad_short.json()["error"]["code"] == "invalid_input"

    missing_reply = client.post("/api/analyze-reply/", {}, format="json")
    assert missing_reply.status_code == 400

    cache.clear()
    monkeypatch.setattr(AnalyzeThrottle, "rate", "1/min", raising=False)
    ok_resp = client.post(
        "/api/analyze-reply/",
        {
            "original_text": "Build a modern website quickly.",
            "current_items": [],
            "reply_text": "Budget is ₹35,000 and 5 pages.",
        },
        format="json",
    )
    assert ok_resp.status_code == 200
    body = ok_resp.json()
    assert set(body.keys()) == {
        "mode",
        "notice",
        "reply_text",
        "proposals",
        "conflicts",
        "unused_lines",
        "meta",
    }
    throttled = client.post(
        "/api/analyze-reply/",
        {
            "original_text": "Build a modern website quickly.",
            "current_items": [],
            "reply_text": "Budget is ₹40,000.",
        },
        format="json",
    )
    assert throttled.status_code == 429
    assert throttled.json()["error"]["code"] == "rate_limited"
