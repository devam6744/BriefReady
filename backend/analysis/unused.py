"""Deterministic unused-sentence detection so nothing in a client request is silently dropped."""
import re
from typing import Any

from .verify import to_utf16

_LINE_RE = re.compile(r"[^\n]+")
_SENTENCE_RE = re.compile(r"[^.!?]+(?:[.!?]+|$)")

_GREETING_RE = re.compile(
    r"^(?:hi|hello|hey|dear)(?:\s+[a-z][a-z\s.]{0,30})?[!.,:\s]*$",
    flags=re.IGNORECASE,
)
_CLOSING_RE = re.compile(
    r"^(?:thanks(?:\s*(?:&|and)\s*regards)?|thank\s+you|regards|warm\s+regards|best\s+regards|best|sincerely|cheers)[!.,:\s]*$",
    flags=re.IGNORECASE,
)


def _is_trivial_line(snippet: str, after_closing: bool) -> bool:
    """Return True if snippet is a greeting, closing/signature, or too short to carry scope."""
    stripped = snippet.strip()
    if not stripped:
        return True
    if _GREETING_RE.match(stripped) or _CLOSING_RE.match(stripped):
        return True
    words = re.findall(r"[A-Za-z0-9\u0900-\u097F]+", stripped)
    alnum_len = sum(len(w) for w in words)
    if after_closing and len(words) <= 4 and len(stripped) <= 45:
        return True
    if alnum_len < 10 or len(words) < 3:
        return True
    return False


def find_unused_lines(
    text: str,
    items: list[dict[str, Any]],
    source: str = "request",
) -> list[dict[str, Any]]:
    """Return uncovered non-trivial sentences from text with UTF-16 code-unit spans."""
    if not text:
        return []

    covered_u16: list[tuple[int, int]] = []
    for item in items:
        if item.get("status") == "missing":
            continue
        if item.get("source", "request") != source:
            continue
        qs = item.get("quote_start")
        qe = item.get("quote_end")
        if isinstance(qs, int) and isinstance(qe, int) and qe > qs:
            covered_u16.append((qs, qe))

    unused: list[dict[str, Any]] = []
    after_closing = False

    for line_match in _LINE_RE.finditer(text):
        line_start, line_end = line_match.span()
        line_raw = text[line_start:line_end].strip()
        if _CLOSING_RE.match(line_raw):
            after_closing = True
            continue

        for sent_match in _SENTENCE_RE.finditer(text, line_start, line_end):
            raw_start, raw_end = sent_match.span()
            raw_seg = text[raw_start:raw_end]
            left_trim = len(raw_seg) - len(raw_seg.lstrip())
            right_trim = len(raw_seg) - len(raw_seg.rstrip())
            c_start = raw_start + left_trim
            c_end = raw_end - right_trim
            if c_start >= c_end:
                continue

            snippet = text[c_start:c_end]
            if _is_trivial_line(snippet, after_closing):
                continue

            after_closing = False
            u_start, u_end = to_utf16(text, c_start, c_end)
            overlaps = any(u_start < it_end and it_start < u_end for it_start, it_end in covered_u16)
            if overlaps:
                continue

            unused.append(
                {
                    "id": f"u{len(unused) + 1}",
                    "text": snippet,
                    "start": u_start,
                    "end": u_end,
                    "source": source,
                }
            )

    return unused
