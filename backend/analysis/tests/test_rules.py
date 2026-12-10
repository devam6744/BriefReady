"""Tests for deterministic vague-word and concrete extractors."""
from analysis.rules import find_concrete, find_vague_terms


def test_vague_terms_sample1():
    text = "Build a modern website quickly."
    hits = find_vague_terms(text)
    quotes = {(h["category"], h["quote"].lower()) for h in hits}
    assert ("design", "modern") in quotes
    assert ("deadline", "quickly") in quotes


def test_vague_terms_sample2():
    text = (
        "Hi! I need a simple website for my bakery ASAP. "
        "Home, Menu and Contact pages. I'll send the photos. It should look modern."
    )
    hits = find_vague_terms(text)
    quotes = {(h["category"], h["quote"].lower()) for h in hits}
    assert ("features", "simple") in quotes
    assert ("deadline", "asap") in quotes
    assert ("design", "modern") in quotes


def test_a_few_pages_maps_to_pages_category():
    text = "I need a few pages and several screens for my site."
    hits = find_vague_terms(text)
    by_quote = {h["quote"].lower(): h["category"] for h in hits}
    assert by_quote["a few"] == "pages"
    assert by_quote["several"] == "pages"


def test_concrete_pages_count_and_list():
    text = "Build 5 pages including Home, Menu and Contact pages."
    hits = find_concrete(text)
    pages_quotes = [h["quote"] for h in hits if h["category"] == "pages"]
    assert "5 pages" in pages_quotes
    assert "Home, Menu and Contact pages" in pages_quotes


def test_concrete_deadline_and_budget():
    text = "Deliver by 15 January 2027 or 2027-02-01 within 3 weeks. Budget ₹40,000 or $1,500."
    hits = find_concrete(text)
    deadlines = [h["quote"] for h in hits if h["category"] == "deadline"]
    budgets = [h["quote"] for h in hits if h["category"] == "budget"]
    assert "by 15 January 2027" in deadlines
    assert "2027-02-01" in deadlines
    assert "within 3 weeks" in deadlines
    assert "₹40,000" in budgets
    assert "$1,500" in budgets


def test_concrete_no_duplicate_overlapping_same_category():
    text = "We need a web app with online ordering and order online plus notifications."
    hits = find_concrete(text)
    deliverables = [h for h in hits if h["category"] == "deliverable"]
    assert len(deliverables) == 1
    assert deliverables[0]["quote"] == "web app"
    features = [h["quote"].lower() for h in hits if h["category"] == "features"]
    assert features.count("online ordering") == 1
    assert features.count("notifications") == 1
