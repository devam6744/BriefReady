"""Tests for brief, checklist, and question builders."""
from analysis.builder import build_brief, build_questions
from analysis.checklist import build_checklist


def _make_item(
    item_id: str,
    category: str,
    label: str,
    status: str,
    text: str,
    quote: str | None = None,
    reason: str | None = None,
    priority: str | None = None,
) -> dict:
    return {
        "id": item_id,
        "category": category,
        "label": label,
        "text": text,
        "status": status,
        "quote": quote,
        "quote_start": 0 if quote else None,
        "quote_end": len(quote) if quote else None,
        "reason": reason,
        "priority": priority,
        "source": "request",
    }


def test_brief_uses_to_be_confirmed_for_missing_and_excludes_unclear():
    items = [
        _make_item("i1", "deliverable", "Project type", "confirmed", "Website", "website"),
        _make_item(
            "i2",
            "design",
            "Design direction",
            "unclear",
            "modern",
            "modern",
            "'modern' does not say what style or reference to follow.",
            "P2",
        ),
        _make_item(
            "i3",
            "budget",
            "Budget",
            "missing",
            "To be confirmed",
            None,
            "No budget or price is mentioned.",
            "P1",
        ),
    ]
    brief = build_brief(items)
    by_id = {f["id"]: f for f in brief["fields"]}
    assert by_id["deliverable"]["value"] == "Website"
    assert by_id["deliverable"]["status"] == "confirmed"
    assert by_id["design"]["value"] == "To be confirmed"
    assert by_id["design"]["status"] == "unclear"
    assert "modern" not in by_id["design"]["value"]
    assert "Client said \u201cmodern\u201d" in by_id["design"]["note"]
    assert by_id["budget"]["value"] == "To be confirmed"
    assert by_id["budget"]["status"] == "missing"
    assert by_id["constraints"]["value"] == "None stated"


def test_questions_ordered_by_priority_capped_at_7_and_include_quote():
    items = [
        _make_item("i1", "hosting", "Hosting and domain", "missing", "To be confirmed", None, "Missing", "P3"),
        _make_item("i2", "revisions", "Revisions", "missing", "To be confirmed", None, "Missing", "P3"),
        _make_item("i3", "design", "Design direction", "unclear", "modern", "modern", "Vague", "P2"),
        _make_item("i4", "content_owner", "Content and assets", "missing", "To be confirmed", None, "Missing", "P2"),
        _make_item("i5", "definition_of_done", "Definition of done", "missing", "To be confirmed", None, "Missing", "P2"),
        _make_item("i6", "platform", "Devices / platform", "missing", "To be confirmed", None, "Missing", "P2"),
        _make_item("i7", "deadline", "Deadline", "unclear", "quickly", "quickly", "Vague", "P1"),
        _make_item("i8", "pages", "Pages / screens", "missing", "To be confirmed", None, "Missing", "P1"),
        _make_item("i9", "budget", "Budget", "missing", "To be confirmed", None, "Missing", "P1"),
    ]
    questions = build_questions(items)
    assert len(questions) == 7
    assert questions[0]["priority"] == "P1"
    assert questions[0]["item_id"] == "i7"
    assert "\u201cquickly\u201d" in questions[0]["text"]
    # P3 items should be pushed out by higher-priority P1 and P2 items
    assert all(q["priority"] in ("P1", "P2") for q in questions)


def test_checklist_groups_and_defaults():
    items = [
        _make_item("i1", "deliverable", "Project type", "confirmed", "Website", "website"),
        _make_item("i2", "budget", "Budget", "confirmed", "$500", "$500"),
        _make_item("i3", "deadline", "Deadline", "missing", "To be confirmed", None, "No delivery date is given.", "P1"),
    ]
    entries = build_checklist(items)
    assert entries[0] == {
        "id": "c1",
        "group": "deliverables",
        "text": "Website",
        "checked": False,
        "item_id": "i1",
    }
    assert entries[1]["group"] == "agreed"
    assert entries[1]["text"] == "Budget: $500"
    assert entries[2]["group"] == "decisions"
    assert entries[2]["text"] == "Confirm Deadline: No delivery date is given."


def test_conflicted_category_keeps_brief_to_be_confirmed():
    items = [
        _make_item("i1", "budget", "Budget", "confirmed", "₹25,000", "₹25,000"),
        _make_item("i2", "budget", "Budget", "confirmed", "₹40,000", "₹40,000"),
    ]
    brief = build_brief(items, conflicted_categories={"budget"})
    by_id = {f["id"]: f for f in brief["fields"]}
    assert by_id["budget"]["value"] == "To be confirmed"
    assert by_id["budget"]["status"] == "unclear"
    assert "conflict" in (by_id["budget"]["note"] or "").lower()


def test_conflict_generates_p1_question_and_respects_max_7():
    items = [
        _make_item("i1", "budget", "Budget", "confirmed", "₹25,000", "₹25,000"),
        _make_item("i2", "budget", "Budget", "confirmed", "₹40,000", "₹40,000"),
        _make_item("i3", "deadline", "Deadline", "missing", "To be confirmed", None, "Missing", "P1"),
    ]
    conflicts = [
        {
            "id": "cf1",
            "category": "budget",
            "label": "Budget",
            "option_a": {"item_id": "i1", "quote": "₹25,000", "text": "₹25,000", "source": "request"},
            "option_b": {"item_id": "i2", "quote": "₹40,000", "text": "₹40,000", "source": "request"},
            "resolved_choice": None,
            "custom_value": None,
        }
    ]
    questions = build_questions(items, conflicts=conflicts)
    assert len(questions) == 2
    assert questions[0]["priority"] == "P1"
    assert "₹25,000" in questions[0]["text"] and "₹40,000" in questions[0]["text"]
