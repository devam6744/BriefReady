"""Tests for quote verification and UTF-16 offset calculation."""
from analysis.verify import locate, to_utf16


def test_locate_exact_match():
    text = "Build a modern website quickly."
    assert locate("modern", text) == (8, 14)


def test_locate_case_insensitive_returns_original_span():
    text = "Need a SIMPLE Website ASAP."
    span = locate("simple website", text)
    assert span is not None
    start, end = span
    assert text[start:end] == "SIMPLE Website"


def test_locate_extra_whitespace_and_newline():
    text = "We need\n  a   contact   form\nsoon."
    span = locate("a contact form", text)
    assert span is not None
    assert text[span[0]:span[1]] == "a   contact   form"


def test_locate_curly_and_straight_quotes():
    text = "I\u2019ll send \u201cpremium\u201d photos."
    span = locate("I'll send \"premium\" photos", text)
    assert span is not None
    assert text[span[0]:span[1]] == "I\u2019ll send \u201cpremium\u201d photos"


def test_locate_rejects_ellipsis_and_missing_and_long():
    text = "Build a modern website quickly."
    assert locate("Build ... quickly", text) is None
    assert locate("Build \u2026 quickly", text) is None
    assert locate("mobile app", text) is None
    assert locate("", text) is None
    assert locate("x" * 301, text + "x" * 301) is None


def test_to_utf16_with_emoji_before_quote():
    text = "Hi \U0001f44b build a website"
    span = locate("website", text)
    assert span is not None
    u_start, u_end = to_utf16(text, *span)
    # In Python code points, emoji is length 1; in UTF-16 code units, it is length 2.
    assert span == (13, 20)
    assert (u_start, u_end) == (14, 21)
    # Verify UTF-16 slicing matches exact quote
    encoded = text.encode("utf-16-le")
    sliced = encoded[u_start * 2 : u_end * 2].decode("utf-16-le")
    assert sliced == "website"
