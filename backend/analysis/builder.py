"""Deterministic brief and prioritised client-question builders."""
from typing import Any

from .rules import SLOT_ORDER, SLOTS

_PRIORITY_RANK = {"P1": 0, "P2": 1, "P3": 2}

_QUESTION_TEMPLATES: dict[str, tuple[str, str]] = {
    "deadline": (
        "What exact date do you need this delivered by?",
        "You mentioned {q}. What exact date do you need this delivered by?",
    ),
    "pages": (
        "How many pages or screens do you need, and what should each one contain?",
        "You mentioned {q}. Exactly how many pages or screens do you need, and which ones?",
    ),
    "features": (
        "What should users be able to do on it (for example a contact form, login, online payments or bookings)?",
        "You mentioned {q}. Which specific features should be included?",
    ),
    "budget": (
        "What budget range do you have in mind?",
        "You mentioned {q}. What is the exact budget range?",
    ),
    "content_owner": (
        "Who will provide the text, images, logo and other content?",
        "You mentioned {q}. Who exactly will provide the text, images and logo?",
    ),
    "design": (
        "Do you have a logo, brand colours or example websites whose look you like?",
        "You mentioned {q}. Can you share one or two examples of the look you want?",
    ),
    "definition_of_done": (
        "How will we decide that the work is complete and accepted?",
        "You mentioned {q}. What exactly must be true for you to accept the work as complete?",
    ),
    "platform": (
        "Which devices or platforms must it work on (phone, desktop, Android, iOS)?",
        "You mentioned {q}. Which devices or platforms exactly?",
    ),
    "hosting": (
        "Do you already have a domain and hosting, or should that be part of the work?",
        "You mentioned {q}. Who will arrange the domain and hosting?",
    ),
    "revisions": (
        "How many rounds of changes are included, and who will maintain it after delivery?",
        "You mentioned {q}. How many rounds of changes and what support do you expect?",
    ),
    "deliverable": (
        "What exactly would you like me to build or deliver?",
        "You mentioned {q}. What exactly should be delivered?",
    ),
}


def _format_quote_for_question(quote: str) -> str:
    """Truncate quote to 80 characters with ellipsis and wrap in curly quotes."""
    trimmed = quote.strip()
    if len(trimmed) > 80:
        trimmed = trimmed[:79].rstrip() + "\u2026"
    return f"\u201c{trimmed}\u201d"


def build_brief(
    items: list[dict[str, Any]],
    conflicted_categories: set[str] | None = None,
) -> dict[str, list[dict[str, Any]]]:
    """Build structured brief fields from verified items using only confirmed facts."""
    conflicted = conflicted_categories or set()
    field_defs: list[tuple[str, str, str, str]] = [
        (slot["id"], slot["id"], slot["label"], "To be confirmed") for slot in SLOTS
    ]
    field_defs.append(("constraints", "constraint", "Constraints", "None stated"))

    fields: list[dict[str, Any]] = []
    for field_id, category, label, fallback_value in field_defs:
        cat_items = [it for it in items if it["category"] == category]
        confirmed = [it for it in cat_items if it["status"] == "confirmed"]
        unclear = [it for it in cat_items if it["status"] == "unclear"]

        if category in conflicted:
            fields.append(
                {
                    "id": field_id,
                    "label": label,
                    "value": fallback_value,
                    "status": "unclear",
                    "note": "Conflicting statements found. Choose one in Conflict Review.",
                    "evidence": [],
                    "item_ids": [it["id"] for it in cat_items],
                }
            )
            continue

        unique_values: list[str] = []
        for it in confirmed:
            if it["text"] not in unique_values:
                unique_values.append(it["text"])

        value = "; ".join(unique_values) if unique_values else fallback_value
        if confirmed:
            status = "confirmed"
        elif unclear:
            status = "unclear"
        else:
            status = "missing"

        note_parts = [
            f"Client said \u201c{it['quote']}\u201d: {it['reason']}"
            for it in unclear
            if it.get("quote") and it.get("reason")
        ]
        note = " ".join(note_parts) if note_parts else None

        evidence: list[str] = []
        for it in confirmed:
            quote = it.get("quote")
            if quote and quote not in evidence:
                evidence.append(quote)

        fields.append(
            {
                "id": field_id,
                "label": label,
                "value": value,
                "status": status,
                "note": note,
                "evidence": evidence,
                "item_ids": [it["id"] for it in cat_items],
            }
        )

    return {"fields": fields}


def build_questions(
    items: list[dict[str, Any]],
    conflicts: list[dict[str, Any]] | None = None,
) -> list[dict[str, Any]]:
    """Build at most 7 prioritised clarification questions from Conflicts, Unclear, and Missing items."""
    questions: list[dict[str, Any]] = []
    seen_conflict_cats: set[str] = set()
    for conflict in conflicts or []:
        cat = conflict["category"]
        if cat in seen_conflict_cats:
            continue
        seen_conflict_cats.add(cat)
        qa = _format_quote_for_question(conflict["option_a"].get("quote") or conflict["option_a"].get("text") or "")
        qb = _format_quote_for_question(conflict["option_b"].get("quote") or conflict["option_b"].get("text") or "")
        questions.append(
            {
                "id": f"q{len(questions) + 1}",
                "text": f"You mentioned conflicting details for {conflict['label']}: {qa} and {qb}. Which one should we follow?",
                "priority": "P1",
                "item_id": conflict["option_a"].get("item_id") or "",
            }
        )
        if len(questions) >= 7:
            return questions

    by_category: dict[str, list[dict[str, Any]]] = {}
    for item in items:
        if item["category"] in seen_conflict_cats:
            continue
        if item["status"] in ("unclear", "missing"):
            by_category.setdefault(item["category"], []).append(item)

    candidates: list[tuple[tuple[int, int, int], str, list[dict[str, Any]]]] = []
    for category, cat_items in by_category.items():
        unclear_items = [it for it in cat_items if it["status"] == "unclear"]
        is_missing_only = 0 if unclear_items else 1
        top_priority = min(
            _PRIORITY_RANK.get(it.get("priority") or "P2", 1) for it in cat_items
        )
        sort_key = (top_priority, is_missing_only, SLOT_ORDER.get(category, 99))
        candidates.append((sort_key, category, cat_items))

    candidates.sort(key=lambda entry: entry[0])

    remaining = 7 - len(questions)
    for _key, category, cat_items in candidates[:remaining]:
        unclear_items = [it for it in cat_items if it["status"] == "unclear"]
        lead_item = unclear_items[0] if unclear_items else cat_items[0]
        priority = lead_item.get("priority") or "P2"

        if unclear_items:
            formatted_quotes = [
                _format_quote_for_question(it["quote"])
                for it in unclear_items[:2]
                if it.get("quote")
            ]
            q_phrase = " and ".join(formatted_quotes)
            if category in _QUESTION_TEMPLATES:
                text = _QUESTION_TEMPLATES[category][1].format(q=q_phrase)
            else:
                text = f"You mentioned {q_phrase}. Can you explain what exactly you mean?"
        else:
            text = _QUESTION_TEMPLATES[category][0]

        questions.append(
            {
                "id": f"q{len(questions) + 1}",
                "text": text,
                "priority": priority,
                "item_id": lead_item["id"],
            }
        )

    return questions
