"""Deterministic conflict detection across deadline, budget, pages, and content_owner."""
import re
from typing import Any

from .rules import CATEGORY_LABELS

CONFLICT_CATEGORIES: tuple[str, ...] = ("deadline", "budget", "pages", "content_owner")

_WORD_NUMBERS: dict[str, int] = {
    "one": 1,
    "two": 2,
    "three": 3,
    "four": 4,
    "five": 5,
    "six": 6,
    "seven": 7,
    "eight": 8,
    "nine": 9,
    "ten": 10,
}

_MONTH_NUMBERS: dict[str, int] = {
    "january": 1,
    "jan": 1,
    "february": 2,
    "feb": 2,
    "march": 3,
    "mar": 3,
    "april": 4,
    "apr": 4,
    "may": 5,
    "june": 6,
    "jun": 6,
    "july": 7,
    "jul": 7,
    "august": 8,
    "aug": 8,
    "september": 9,
    "sep": 9,
    "sept": 9,
    "october": 10,
    "oct": 10,
    "november": 11,
    "nov": 11,
    "december": 12,
    "dec": 12,
}

_BUDGET_VAL_RE = re.compile(
    r"(?:(₹|rs\.?|inr|\$|usd|€|eur)\s*)?(\d[\d,]*(?:\.\d+)?)\s*(k|lakh|lakhs|thousand|million|m)?\b",
    flags=re.IGNORECASE,
)
_ISO_DATE_RE = re.compile(r"\b(\d{4})-(\d{2})-(\d{2})\b")
_SLASH_DATE_RE = re.compile(r"\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b")
_DM_DATE_RE = re.compile(
    r"\b(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)(?:\s+(\d{4}))?\b",
    flags=re.IGNORECASE,
)
_MD_DATE_RE = re.compile(
    r"\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\s+(\d{1,2})(?:,?\s+(\d{4}))?\b",
    flags=re.IGNORECASE,
)
_DURATION_RE = re.compile(
    r"\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(days?|weeks?|months?)\b",
    flags=re.IGNORECASE,
)
_PAGES_COUNT_RE = re.compile(
    r"\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:pages?|screens?)\b",
    flags=re.IGNORECASE,
)
_CLIENT_ACTOR_RE = re.compile(r"\b(?:i['’]?ll|i\s+will|i\s+can|we['’]?ll|we\s+will|we\s+can|client)\b", flags=re.IGNORECASE)
_PROVIDER_ACTOR_RE = re.compile(
    r"\b(?:you['’]?ll|you\s+will|you\s+can|developer|freelancer|agency|team\s+will)\b",
    flags=re.IGNORECASE,
)


def _norm_currency(sym: str | None) -> str | None:
    if not sym:
        return None
    low = sym.lower().rstrip(".")
    if low in ("₹", "rs", "inr"):
        return "INR"
    if low in ("$", "usd"):
        return "USD"
    if low in ("€", "eur"):
        return "EUR"
    return low.upper()


def _parse_budget(item: dict[str, Any]) -> tuple[str | None, float] | None:
    raw = f"{item.get('quote') or ''} {item.get('text') or ''}"
    for match in _BUDGET_VAL_RE.finditer(raw):
        sym, num_str, mult = match.groups()
        try:
            val = float(num_str.replace(",", ""))
        except ValueError:
            continue
        mult_low = (mult or "").lower()
        if mult_low == "k" or mult_low == "thousand":
            val *= 1_000
        elif mult_low in ("lakh", "lakhs"):
            val *= 100_000
        elif mult_low in ("million", "m"):
            val *= 1_000_000
        return (_norm_currency(sym), round(val, 2))
    return None


def _parse_deadline(item: dict[str, Any]) -> tuple[Any, ...] | None:
    raw = f"{item.get('quote') or ''} {item.get('text') or ''}".strip()
    m = _ISO_DATE_RE.search(raw)
    if m:
        return ("date", int(m.group(1)), int(m.group(2)), int(m.group(3)))
    m = _DM_DATE_RE.search(raw)
    if m:
        return ("date", int(m.group(3) or 0), _MONTH_NUMBERS[m.group(2).lower()], int(m.group(1)))
    m = _MD_DATE_RE.search(raw)
    if m:
        return ("date", int(m.group(3) or 0), _MONTH_NUMBERS[m.group(1).lower()], int(m.group(2)))
    m = _SLASH_DATE_RE.search(raw)
    if m:
        a, b, yr = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if yr < 100:
            yr += 2000
        month, day = (a, b) if a <= 12 else (b, a)
        return ("date", yr, month, day)
    m = _DURATION_RE.search(raw)
    if m:
        num = _WORD_NUMBERS.get(m.group(1).lower()) or int(m.group(1))
        unit = m.group(2).lower().rstrip("s")
        return ("dur", num, unit)
    cleaned = re.sub(r"^(?:by|before|until|on|within|in)\s+", "", raw.lower()).strip()
    return ("raw", cleaned) if cleaned else None


def _parse_pages(item: dict[str, Any]) -> dict[str, Any] | None:
    raw = (item.get("quote") or item.get("text") or "").strip()
    m = _PAGES_COUNT_RE.search(raw)
    if m:
        tok = m.group(1).lower()
        count = _WORD_NUMBERS.get(tok) or int(tok)
        return {"kind": "count", "count": count, "names": ()}

    list_body = re.sub(r"\s+(?:pages?|screens?)\b.*$", "", raw, flags=re.IGNORECASE).strip()
    parts = [
        p.strip().lower()
        for p in re.split(r"\s*(?:,|&|\band\b)\s*", list_body, flags=re.IGNORECASE)
        if p.strip()
    ]
    if len(parts) >= 2:
        return {"kind": "list", "count": len(parts), "names": tuple(sorted(parts))}
    return None


def _parse_content_owner(item: dict[str, Any]) -> str:
    raw = (item.get("quote") or item.get("text") or "").strip()
    if _CLIENT_ACTOR_RE.search(raw):
        return "client"
    if _PROVIDER_ACTOR_RE.search(raw):
        return "provider"
    return "unspecified"


def _same_span(a: dict[str, Any], b: dict[str, Any]) -> bool:
    if a.get("source", "request") != b.get("source", "request"):
        return False
    as_, ae = a.get("quote_start"), a.get("quote_end")
    bs, be = b.get("quote_start"), b.get("quote_end")
    if isinstance(as_, int) and isinstance(ae, int) and isinstance(bs, int) and isinstance(be, int):
        return as_ < be and bs < ae
    return False


def _items_conflict(category: str, a: dict[str, Any], b: dict[str, Any]) -> bool:
    """Return True if two confirmed items in the same category genuinely disagree."""
    if _same_span(a, b):
        return False
    qa = (a.get("quote") or a.get("text") or "").strip().lower()
    qb = (b.get("quote") or b.get("text") or "").strip().lower()
    if qa == qb:
        return False

    if category == "budget":
        ba, bb = _parse_budget(a), _parse_budget(b)
        if ba and bb:
            curr_a, amt_a = ba
            curr_b, amt_b = bb
            if curr_a and curr_b and curr_a != curr_b:
                return True
            return amt_a != amt_b
        return False

    if category == "deadline":
        da, db = _parse_deadline(a), _parse_deadline(b)
        if not da or not db:
            return False
        if da[0] == "date" and db[0] == "date":
            ya, ma, day_a = da[1], da[2], da[3]
            yb, mb, day_b = db[1], db[2], db[3]
            if (ma, day_a) == (mb, day_b) and (ya == 0 or yb == 0 or ya == yb):
                return False
            return True
        return da != db

    if category == "pages":
        pa, pb = _parse_pages(a), _parse_pages(b)
        if not pa or not pb:
            return False
        if pa["count"] != pb["count"]:
            return True
        if pa["kind"] == "list" and pb["kind"] == "list":
            return pa["names"] != pb["names"]
        return False

    if category == "content_owner":
        oa, ob = _parse_content_owner(a), _parse_content_owner(b)
        if oa != "unspecified" and ob != "unspecified":
            return oa != ob
        return False

    return False


def _snapshot(item: dict[str, Any]) -> dict[str, Any]:
    return {
        "item_id": item.get("id"),
        "text": item.get("text"),
        "quote": item.get("quote"),
        "quote_start": item.get("quote_start"),
        "quote_end": item.get("quote_end"),
        "source": item.get("source", "request"),
    }


def detect_conflicts(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Detect conflicting confirmed claims in deadline, budget, pages, and content_owner."""
    conflicts: list[dict[str, Any]] = []
    seen_pairs: set[tuple[str, str, str]] = set()

    for category in CONFLICT_CATEGORIES:
        confirmed = [
            it
            for it in items
            if it.get("category") == category and it.get("status") == "confirmed"
        ]
        if len(confirmed) < 2:
            continue

        anchor = confirmed[0]
        for candidate in confirmed[1:]:
            if not _items_conflict(category, anchor, candidate):
                continue
            key = (
                category,
                (anchor.get("quote") or "").strip().lower(),
                (candidate.get("quote") or "").strip().lower(),
            )
            if key in seen_pairs:
                continue
            seen_pairs.add(key)
            conflicts.append(
                {
                    "id": f"cf{len(conflicts) + 1}",
                    "category": category,
                    "label": CATEGORY_LABELS[category],
                    "option_a": _snapshot(anchor),
                    "option_b": _snapshot(candidate),
                    "resolved_choice": None,
                    "custom_value": None,
                }
            )

    return conflicts
