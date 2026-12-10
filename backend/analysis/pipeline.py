"""End-to-end deterministic + optional AI analysis pipeline."""
import re
import time
from typing import Any

from .builder import build_brief, build_questions
from .checklist import build_checklist
from .rules import (
    ALLOWED_CATEGORIES,
    CATEGORY_LABELS,
    SLOT_BY_ID,
    SLOT_ORDER,
    SLOTS,
    find_concrete,
    find_matching_vague_in_quote,
    find_vague_terms,
)
from .verify import to_utf16

RULES_ONLY_NOTICE = (
    "AI analysis is unavailable right now, so this result uses basic rules and may "
    "detect fewer points. Please review it carefully."
)

_STATUS_RANK = {"confirmed": 0, "unclear": 1, "missing": 2}
_NUMBER_RE = re.compile(r"\b\d+(?:[.,]\d+)?\b")
_MONTH_RE = re.compile(
    r"\b(?:january|february|march|april|may|june|july|august|september|october|november|december|"
    r"jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\b",
    flags=re.IGNORECASE,
)
_CURRENCY_RE = re.compile(r"[₹$€£¥]|\b(?:rs|inr|usd|eur)\b", flags=re.IGNORECASE)


def normalise_text(raw: str) -> str:
    """Normalise line endings, strip control chars (except \\n and \\t), and trim."""
    text = raw.replace("\r\n", "\n").replace("\r", "\n")
    cleaned = "".join(
        ch
        for ch in text
        if ch in ("\n", "\t") or (ord(ch) >= 32 and not (127 <= ord(ch) <= 159))
    )
    return cleaned.strip()


def _overlaps_same_category(
    items: list[dict[str, Any]], category: str, start: int, end: int
) -> bool:
    """Check whether [start, end) overlaps any existing span in the same category."""
    return any(
        it["category"] == category
        and it.get("_start") is not None
        and start < it["_end"]
        and it["_start"] < end
        for it in items
    )


def _apply_wording_guard(text: str, quote: str) -> str:
    """Ensure numbers, month names, and currency markers in text also appear in quote."""
    quote_lower = quote.lower()
    for pattern in (_NUMBER_RE, _MONTH_RE, _CURRENCY_RE):
        for match in pattern.finditer(text):
            token = match.group(0).lower()
            if token not in quote_lower:
                return quote
    return text


def _priority_for(category: str, status: str) -> str | None:
    """Return slot priority for Unclear/Missing items, or None for Confirmed."""
    if status == "confirmed":
        return None
    slot = SLOT_BY_ID.get(category)
    return slot["priority"] if slot else "P2"


def run(text: str, use_ai: bool = True) -> dict[str, Any]:
    """Run normalisation, rule extraction, optional AI extraction, merging, and builders."""
    started = time.perf_counter()
    normalised = normalise_text(text)

    vague_hits = find_vague_terms(normalised)
    concrete_hits = find_concrete(normalised)

    # Phase 1 runs deterministically; Phase 2 will wire llm.extract here.
    ai_items: list[dict[str, Any]] = []
    rejected_quotes = 0
    model_used: str | None = None
    mode = "rules_only"
    notice: str | None = RULES_ONLY_NOTICE
    _ = use_ai

    merged: list[dict[str, Any]] = list(ai_items)

    # Step 2: add non-overlapping concrete rule hits
    for hit in concrete_hits:
        if not _overlaps_same_category(merged, hit["category"], hit["start"], hit["end"]):
            merged.append(
                {
                    "category": hit["category"],
                    "text": hit["text"],
                    "status": hit["status"],
                    "quote": hit["quote"],
                    "reason": hit.get("reason"),
                    "_start": hit["start"],
                    "_end": hit["end"],
                }
            )

    # Step 3: downgrade confirmed design/deadline items containing vague terms and no digits
    for item in merged:
        if (
            item["status"] == "confirmed"
            and item["category"] in ("design", "deadline")
            and item.get("quote")
            and not any(ch.isdigit() for ch in item["quote"])
        ):
            vague_match = find_matching_vague_in_quote(item["category"], item["quote"])
            if vague_match is not None:
                item["status"] = "unclear"
                item["reason"] = vague_match["reason"]

    # Step 4: add non-overlapping vague hits as Unclear items
    for hit in vague_hits:
        if not _overlaps_same_category(merged, hit["category"], hit["start"], hit["end"]):
            merged.append(
                {
                    "category": hit["category"],
                    "text": hit["quote"],
                    "status": "unclear",
                    "quote": hit["quote"],
                    "reason": hit["reason"],
                    "_start": hit["start"],
                    "_end": hit["end"],
                }
            )

    # Step 5: add Missing items for any slot without confirmed or unclear coverage
    covered_categories = {
        it["category"] for it in merged if it["status"] in ("confirmed", "unclear")
    }
    for slot in SLOTS:
        if slot["id"] not in covered_categories:
            merged.append(
                {
                    "category": slot["id"],
                    "text": "To be confirmed",
                    "status": "missing",
                    "quote": None,
                    "reason": slot["why_missing"],
                    "_start": None,
                    "_end": None,
                }
            )

    # Normalise categories, priority, wording guard, UTF-16 offsets, and sort
    for item in merged:
        if item["category"] not in ALLOWED_CATEGORIES:
            item["category"] = "other"
        item["label"] = CATEGORY_LABELS[item["category"]]
        item["priority"] = _priority_for(item["category"], item["status"])
        if item["status"] in ("confirmed", "unclear") and item.get("quote"):
            item["text"] = _apply_wording_guard(item["text"], item["quote"])

    merged.sort(
        key=lambda it: (
            _STATUS_RANK[it["status"]],
            SLOT_ORDER.get(it["category"], 99),
            it["_start"] if it["_start"] is not None else 0,
        )
    )

    final_items: list[dict[str, Any]] = []
    for idx, item in enumerate(merged, start=1):
        start = item.pop("_start")
        end = item.pop("_end")
        if start is not None and end is not None and item["quote"] is not None:
            u_start, u_end = to_utf16(normalised, start, end)
        else:
            u_start, u_end = None, None

        final_items.append(
            {
                "id": f"i{idx}",
                "category": item["category"],
                "label": item["label"],
                "text": item["text"],
                "status": item["status"],
                "quote": item["quote"],
                "quote_start": u_start,
                "quote_end": u_end,
                "reason": item.get("reason"),
                "priority": item["priority"],
                "source": "request",
            }
        )

    brief = build_brief(final_items)
    checklist = build_checklist(final_items)
    questions = build_questions(final_items)
    elapsed_ms = int((time.perf_counter() - started) * 1000)

    return {
        "mode": mode,
        "notice": notice,
        "original_text": normalised,
        "items": final_items,
        "brief": brief,
        "checklist": checklist,
        "questions": questions,
        "meta": {
            "model": model_used,
            "elapsed_ms": elapsed_ms,
            "rejected_quotes": rejected_quotes,
            "version": "1.0",
        },
    }
