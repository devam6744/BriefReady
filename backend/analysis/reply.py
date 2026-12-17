"""Client reply analysis, quote verification, and conflict detection."""
import time
import uuid
from typing import Any

from .conflicts import detect_conflicts
from .pipeline import extract_verified_items, finalise_items, normalise_text
from .unused import find_unused_lines


def _sanitize_current_items(raw_items: Any) -> list[dict[str, Any]]:
    """Defensively normalise caller-supplied item snapshots (untrusted client payload)."""
    if not isinstance(raw_items, list):
        return []
    cleaned: list[dict[str, Any]] = []
    for raw in raw_items[:80]:
        if not isinstance(raw, dict):
            continue
        status = raw.get("status")
        if status not in ("confirmed", "unclear", "missing"):
            continue
        cat = raw.get("category")
        if not isinstance(cat, str) or not cat:
            continue
        cleaned.append(
            {
                "id": str(raw.get("id") or "")[:40],
                "category": cat[:40],
                "label": str(raw.get("label") or cat)[:80],
                "text": str(raw.get("text") or "")[:300],
                "status": status,
                "quote": raw.get("quote") if isinstance(raw.get("quote"), str) else None,
                "quote_start": raw.get("quote_start")
                if isinstance(raw.get("quote_start"), int)
                else None,
                "quote_end": raw.get("quote_end")
                if isinstance(raw.get("quote_end"), int)
                else None,
                "reason": raw.get("reason") if isinstance(raw.get("reason"), str) else None,
                "priority": raw.get("priority")
                if raw.get("priority") in ("P1", "P2", "P3")
                else None,
                "source": "reply" if raw.get("source") == "reply" else "request",
            }
        )
    return cleaned


def analyze_reply(
    original_text: str,
    current_items: list[dict[str, Any]],
    reply_text: str,
    use_ai: bool = True,
) -> dict[str, Any]:
    """Extract verified proposals, conflicts, and unused lines from a pasted client reply."""
    started = time.perf_counter()
    _ = original_text
    normalised_reply = normalise_text(reply_text)
    safe_current = _sanitize_current_items(current_items)

    merged, mode, notice, model_used, rejected_quotes = extract_verified_items(
        normalised_reply, source="reply", use_ai=use_ai
    )
    prefix = f"r-{uuid.uuid4().hex[:6]}-"
    reply_items = finalise_items(merged, normalised_reply, source="reply", id_prefix=prefix)

    combined = safe_current + reply_items
    all_conflicts = detect_conflicts(combined)
    reply_item_ids = {it["id"] for it in reply_items}
    reply_conflicts: list[dict[str, Any]] = []
    conflict_by_reply_item: dict[str, dict[str, Any]] = {}

    for cf in all_conflicts:
        opt_a_id = cf["option_a"].get("item_id")
        opt_b_id = cf["option_b"].get("item_id")
        if opt_a_id in reply_item_ids or opt_b_id in reply_item_ids:
            cf_copy = {**cf, "id": f"cf-{uuid.uuid4().hex[:6]}"}
            reply_conflicts.append(cf_copy)
            if opt_b_id in reply_item_ids:
                conflict_by_reply_item[opt_b_id] = cf_copy
            if opt_a_id in reply_item_ids:
                conflict_by_reply_item[opt_a_id] = cf_copy

    proposals: list[dict[str, Any]] = []
    for idx, r_item in enumerate(reply_items, start=1):
        cat = r_item["category"]
        matched_cf = conflict_by_reply_item.get(r_item["id"])
        unresolved = [
            it
            for it in safe_current
            if it["category"] == cat and it["status"] in ("missing", "unclear")
        ]
        target_id = unresolved[0]["id"] if unresolved else None

        if matched_cf is not None:
            action = "conflict"
            conflict_id = matched_cf["id"]
            summary = f"Conflicts with existing {r_item['label']}: compare quotes in Conflicts"
        elif r_item["status"] == "confirmed" and unresolved:
            action = "resolve"
            conflict_id = None
            summary = f"Settles {r_item['label']}: {r_item['text']}"
        elif r_item["status"] == "unclear":
            action = "clarify"
            conflict_id = None
            summary = f"Still unclear ({r_item['label']}): {r_item['text']}"
        else:
            action = "add"
            conflict_id = None
            summary = f"Adds {r_item['label']}: {r_item['text']}"

        proposals.append(
            {
                "id": f"p{idx}",
                "action": action,
                "target_item_id": target_id,
                "conflict_id": conflict_id,
                "summary": summary,
                "item": r_item,
            }
        )

    unused_lines = find_unused_lines(normalised_reply, reply_items, source="reply")
    elapsed_ms = int((time.perf_counter() - started) * 1000)

    return {
        "mode": mode,
        "notice": notice,
        "reply_text": normalised_reply,
        "proposals": proposals,
        "conflicts": reply_conflicts,
        "unused_lines": unused_lines,
        "meta": {
            "model": model_used,
            "elapsed_ms": elapsed_ms,
            "rejected_quotes": rejected_quotes,
            "version": "1.0",
        },
    }
