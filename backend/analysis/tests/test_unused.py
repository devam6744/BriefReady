"""Unit tests for unused-sentence detection with UTF-16 offsets."""
from analysis.unused import find_unused_lines
from analysis.verify import to_utf16


def test_uncovered_sentence_detected_with_exact_utf16_offsets():
    text = "Hey 👋 Need a modern website. Also integrate inventory CSV sync nightly."
    # Cover only "modern website" in sentence 1
    c_start = text.index("modern website")
    c_end = c_start + len("modern website")
    u_start, u_end = to_utf16(text, c_start, c_end)
    items = [
        {
            "id": "i1",
            "status": "confirmed",
            "quote": "modern website",
            "quote_start": u_start,
            "quote_end": u_end,
            "source": "request",
        }
    ]

    unused = find_unused_lines(text, items, source="request")
    assert len(unused) == 1
    entry = unused[0]
    assert entry["id"] == "u1"
    assert entry["text"] == "Also integrate inventory CSV sync nightly."
    assert entry["source"] == "request"
    sliced = text.encode("utf-16-le")[entry["start"] * 2 : entry["end"] * 2].decode("utf-16-le")
    assert sliced == entry["text"]


def test_covered_sentence_and_greeting_signature_ignored():
    text = "Hi!\nBuild a modern website.\nThanks,\nDr. Mehta"
    w_start = text.index("website")
    w_end = w_start + len("website")
    u_start, u_end = to_utf16(text, w_start, w_end)
    items = [
        {
            "id": "i1",
            "status": "confirmed",
            "quote": "website",
            "quote_start": u_start,
            "quote_end": u_end,
            "source": "request",
        }
    ]

    unused = find_unused_lines(text, items, source="request")
    assert unused == []


def test_only_same_source_items_mask_sentences():
    text = "Please support Hindi and Marathi content. Send weekly PDF exports."
    s_start = text.index("Hindi")
    s_end = s_start + len("Hindi")
    u_start, u_end = to_utf16(text, s_start, s_end)
    items = [
        {
            "id": "i1",
            "status": "confirmed",
            "quote": "Hindi",
            "quote_start": u_start,
            "quote_end": u_end,
            "source": "reply",
        }
    ]

    unused = find_unused_lines(text, items, source="request")
    assert len(unused) == 2
