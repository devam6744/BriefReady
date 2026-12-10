"""Deterministic quote verification and UTF-16 offset helpers."""
import re

_APOSTROPHES = {"'", "\u2019", "\u2018"}
_DOUBLE_QUOTES = {'"', "\u201c", "\u201d"}


def _escape_token(token: str) -> str:
    """Escape a token for regex while tolerating curly/straight quote variants."""
    parts: list[str] = []
    for ch in token:
        if ch in _APOSTROPHES:
            parts.append("['\u2019\u2018]")
        elif ch in _DOUBLE_QUOTES:
            parts.append('["\u201c\u201d]')
        else:
            parts.append(re.escape(ch))
    return "".join(parts)


def locate(quote: str, text: str) -> tuple[int, int] | None:
    """Find quote verbatim in text (case- and whitespace-tolerant) and return code-point span."""
    if not isinstance(quote, str) or not isinstance(text, str):
        return None
    if not quote.strip() or len(quote) > 300:
        return None
    if "..." in quote or "\u2026" in quote:
        return None

    tokens = quote.split()
    if not tokens:
        return None

    pattern = r"\s+".join(_escape_token(tok) for tok in tokens)
    match = re.search(pattern, text, flags=re.IGNORECASE)
    if match is None:
        return None
    return (match.start(), match.end())


def to_utf16(text: str, start: int, end: int) -> tuple[int, int]:
    """Convert Python code-point indices into UTF-16 code-unit offsets for JS slicing."""
    u_start = len(text[:start].encode("utf-16-le")) // 2
    u_end = len(text[:end].encode("utf-16-le")) // 2
    return (u_start, u_end)
