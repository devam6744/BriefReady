"""Deterministic deliverables, agreed items, and decisions checklist builder."""
from typing import Any

_PRIORITY_RANK = {"P1": 0, "P2": 1, "P3": 2}
_DELIVERABLE_CATEGORIES = {"deliverable", "pages", "features"}


def build_checklist(
    items: list[dict[str, Any]],
    conflicts: list[dict[str, Any]] | None = None,
) -> list[dict[str, Any]]:
    """Build grouped checklist entries deterministically from merged items."""
    deliverables: list[tuple[str, str, str]] = []
    agreed: list[tuple[str, str, str]] = []
    decisions: list[tuple[int, str, str, str]] = []
    conflicted_categories = {c["category"] for c in (conflicts or [])}

    for item in items:
        status = item["status"]
        category = item["category"]
        if status == "confirmed":
            if category in conflicted_categories:
                continue
            if category in _DELIVERABLE_CATEGORIES:
                deliverables.append(("deliverables", item["text"], item["id"]))
            else:
                agreed.append(("agreed", f"{item['label']}: {item['text']}", item["id"]))
        else:
            rank = _PRIORITY_RANK.get(item.get("priority") or "P2", 1)
            decisions.append(
                (rank, "decisions", f"Confirm {item['label']}: {item['reason']}", item["id"])
            )

    for conflict in conflicts or []:
        qa = conflict["option_a"].get("quote") or conflict["option_a"].get("text")
        qb = conflict["option_b"].get("quote") or conflict["option_b"].get("text")
        decisions.append(
            (
                0,
                "decisions",
                f"Resolve {conflict['label']} conflict: \u201c{qa}\u201d vs \u201c{qb}\u201d",
                conflict["option_a"].get("item_id") or "",
            )
        )

    decisions.sort(key=lambda entry: entry[0])

    entries: list[dict[str, Any]] = []
    for group, text, item_id in deliverables + agreed:
        entries.append(
            {
                "id": f"c{len(entries) + 1}",
                "group": group,
                "text": text,
                "checked": False,
                "item_id": item_id,
            }
        )
    for _rank, group, text, item_id in decisions:
        entries.append(
            {
                "id": f"c{len(entries) + 1}",
                "group": group,
                "text": text,
                "checked": False,
                "item_id": item_id,
            }
        )
    return entries
