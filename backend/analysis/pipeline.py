"""End-to-end deterministic + optional AI analysis pipeline."""
import re
import time
from typing import Any

from . import llm
from .builder import build_brief, build_questions
from .checklist import build_checklist
from .conflicts import detect_conflicts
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
from .unused import find_unused_lines
from .verify import locate, to_utf16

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


def _verify_ai_items(
    raw_items: list[dict[str, Any]], text: str
) -> tuple[list[dict[str, Any]], int]:
    """Verify AI quotes against original text; drop and count unverifiable items."""
    verified: list[dict[str, Any]] = []
    rejected = 0

    for raw in raw_items:
        span = locate(raw.get("quote", ""), text)
        if span is None:
            rejected += 1
            continue
        start, end = span
        exact_quote = text[start:end]
        category = raw.get("category", "other")
        if category not in ALLOWED_CATEGORIES:
            category = "other"
        status = raw.get("status")
        if status not in ("confirmed", "unclear"):
            rejected += 1
            continue
        item_text = (raw.get("text") or "").strip() or exact_quote
        reason = raw.get("reason") if status == "unclear" else None
        if status == "unclear" and not reason:
            reason = "Mentioned without specific details."

        verified.append(
            {
                "category": category,
                "text": item_text,
                "status": status,
                "quote": exact_quote,
                "reason": reason,
                "_start": start,
                "_end": end,
            }
        )

    return verified, rejected


def extract_verified_items(
    normalised: str,
    source: str = "request",
    use_ai: bool = True,
) -> tuple[list[dict[str, Any]], str, str | None, str | None, int]:
    """Run AI + rule extraction on normalised text, returning verified sorted spans."""
    vague_hits = find_vague_terms(normalised)
    concrete_hits = find_concrete(normalised)

    ai_items: list[dict[str, Any]] = []
    rejected_quotes = 0
    model_used: str | None = None

    if use_ai:
        try:
            raw_ai_items, model_used = llm.extract(normalised)
            ai_items, rejected_quotes = _verify_ai_items(raw_ai_items, normalised)
            mode = "ai"
            notice: str | None = None
        except llm.AIUnavailable:
            ai_items = []
            model_used = None
            mode = "rules_only"
            notice = RULES_ONLY_NOTICE
    else:
        mode = "rules_only"
        notice = RULES_ONLY_NOTICE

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

    return merged, mode, notice, model_used, rejected_quotes


def finalise_items(
    merged: list[dict[str, Any]],
    normalised: str,
    source: str = "request",
    id_prefix: str = "i",
) -> list[dict[str, Any]]:
    """Normalise categories, assign priorities, guard wording, sort, and compute UTF-16 offsets."""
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
            it["_start"] if it.get("_start") is not None else 0,
        )
    )

    final_items: list[dict[str, Any]] = []
    for idx, item in enumerate(merged, start=1):
        start = item.pop("_start", None)
        end = item.pop("_end", None)
        if start is not None and end is not None and item["quote"] is not None:
            u_start, u_end = to_utf16(normalised, start, end)
        else:
            u_start, u_end = None, None

        final_items.append(
            {
                "id": f"{id_prefix}{idx}",
                "category": item["category"],
                "label": item["label"],
                "text": item["text"],
                "status": item["status"],
                "quote": item["quote"],
                "quote_start": u_start,
                "quote_end": u_end,
                "reason": item.get("reason"),
                "priority": item["priority"],
                "source": source,
            }
        )
    return final_items


def run(text: str, use_ai: bool = True) -> dict[str, Any]:
    """Run normalisation, rule extraction, optional AI extraction, merging, and builders."""
    started = time.perf_counter()
    normalised = normalise_text(text)

    merged, mode, notice, model_used, rejected_quotes = extract_verified_items(
        normalised, source="request", use_ai=use_ai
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

    final_items = finalise_items(merged, normalised, source="request", id_prefix="i")

    conflicts = detect_conflicts(final_items)
    conflicted_categories = {c["category"] for c in conflicts}
    unused_lines = find_unused_lines(normalised, final_items, source="request")

    brief = build_brief(final_items, conflicted_categories=conflicted_categories)
    checklist = build_checklist(final_items, conflicts=conflicts)
    questions = build_questions(final_items, conflicts=conflicts)
    elapsed_ms = int((time.perf_counter() - started) * 1000)

    return {
        "mode": mode,
        "notice": notice,
        "original_text": normalised,
        "items": final_items,
        "brief": brief,
        "checklist": checklist,
        "questions": questions,
        "conflicts": conflicts,
        "unused_lines": unused_lines,
        "meta": {
            "model": model_used,
            "elapsed_ms": elapsed_ms,
            "rejected_quotes": rejected_quotes,
            "version": "1.0",
        },
    }
