"""Unit tests for deterministic conflict detection across request and reply items."""
from analysis.conflicts import detect_conflicts


def test_budget_and_deadline_disagreements_emit_conflicts():
    items = [
        {
            "id": "i1",
            "category": "budget",
            "label": "Budget",
            "text": "₹25,000",
            "status": "confirmed",
            "quote": "₹25,000",
            "source": "request",
        },
        {
            "id": "i2",
            "category": "budget",
            "label": "Budget",
            "text": "₹40,000",
            "status": "confirmed",
            "quote": "₹40,000",
            "source": "reply",
        },
        {
            "id": "i3",
            "category": "deadline",
            "label": "Deadline",
            "text": "by 15 January",
            "status": "confirmed",
            "quote": "by 15 January",
            "source": "request",
        },
        {
            "id": "i4",
            "category": "deadline",
            "label": "Deadline",
            "text": "by 25 January",
            "status": "confirmed",
            "quote": "by 25 January",
            "source": "reply",
        },
    ]

    conflicts = detect_conflicts(items)
    assert len(conflicts) == 2
    assert {c["category"] for c in conflicts} == {"budget", "deadline"}
    for c in conflicts:
        assert c["resolved_choice"] is None
        assert c["custom_value"] is None
        assert c["option_a"]["quote"] != c["option_b"]["quote"]


def test_pages_count_matching_pages_list_no_false_conflict():
    items = [
        {
            "id": "i1",
            "category": "pages",
            "label": "Pages / screens",
            "text": "5 page",
            "status": "confirmed",
            "quote": "5 page",
            "source": "request",
        },
        {
            "id": "i2",
            "category": "pages",
            "label": "Pages / screens",
            "text": "Home, Services, Doctors, FAQ and Contact pages",
            "status": "confirmed",
            "quote": "Home, Services, Doctors, FAQ and Contact pages",
            "source": "request",
        },
    ]

    assert detect_conflicts(items) == []


def test_pages_disagreeing_counts_emit_conflict():
    items = [
        {
            "id": "i1",
            "category": "pages",
            "label": "Pages / screens",
            "text": "5 pages",
            "status": "confirmed",
            "quote": "5 pages",
            "source": "request",
        },
        {
            "id": "i2",
            "category": "pages",
            "label": "Pages / screens",
            "text": "8 pages",
            "status": "confirmed",
            "quote": "8 pages",
            "source": "reply",
        },
    ]

    conflicts = detect_conflicts(items)
    assert len(conflicts) == 1
    assert conflicts[0]["id"] == "cf1"
    assert conflicts[0]["category"] == "pages"
    assert conflicts[0]["option_a"]["quote"] == "5 pages"
    assert conflicts[0]["option_b"]["quote"] == "8 pages"


def test_content_owner_disagreement_between_request_and_reply():
    items = [
        {
            "id": "i1",
            "category": "content_owner",
            "label": "Content and assets",
            "text": "I'll provide the copy and photos",
            "status": "confirmed",
            "quote": "I'll provide the copy and photos",
            "source": "request",
        },
        {
            "id": "i2",
            "category": "content_owner",
            "label": "Content and assets",
            "text": "You will write and provide all copy",
            "status": "confirmed",
            "quote": "You will write and provide all copy",
            "source": "reply",
        },
    ]

    conflicts = detect_conflicts(items)
    assert len(conflicts) == 1
    assert conflicts[0]["category"] == "content_owner"
    assert conflicts[0]["option_a"]["source"] == "request"
    assert conflicts[0]["option_b"]["source"] == "reply"
