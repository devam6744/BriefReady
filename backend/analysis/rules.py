"""Deterministic vague-word rules, concrete regex extractors, and slot metadata."""
import re
from typing import Any

SLOTS: list[dict[str, str]] = [
    {
        "id": "deliverable",
        "label": "Project type",
        "priority": "P1",
        "why_missing": "The request does not say what exactly is to be built.",
    },
    {
        "id": "pages",
        "label": "Pages / screens",
        "priority": "P1",
        "why_missing": "Number and type of pages or screens are not stated.",
    },
    {
        "id": "features",
        "label": "Features",
        "priority": "P1",
        "why_missing": "What users must be able to do is not stated.",
    },
    {
        "id": "deadline",
        "label": "Deadline",
        "priority": "P1",
        "why_missing": "No delivery date is given.",
    },
    {
        "id": "budget",
        "label": "Budget",
        "priority": "P1",
        "why_missing": "No budget or price is mentioned.",
    },
    {
        "id": "content_owner",
        "label": "Content and assets",
        "priority": "P2",
        "why_missing": "It is not stated who provides text, images and logo.",
    },
    {
        "id": "design",
        "label": "Design direction",
        "priority": "P2",
        "why_missing": "No style, brand or reference is given.",
    },
    {
        "id": "definition_of_done",
        "label": "Definition of done",
        "priority": "P2",
        "why_missing": "It is not stated how completion will be judged.",
    },
    {
        "id": "platform",
        "label": "Devices / platform",
        "priority": "P2",
        "why_missing": "Devices or platforms are not stated.",
    },
    {
        "id": "hosting",
        "label": "Hosting and domain",
        "priority": "P3",
        "why_missing": "Hosting and domain are not mentioned.",
    },
    {
        "id": "revisions",
        "label": "Revisions and maintenance",
        "priority": "P3",
        "why_missing": "Change rounds and later maintenance are not mentioned.",
    },
]

SLOT_BY_ID: dict[str, dict[str, str]] = {slot["id"]: slot for slot in SLOTS}
SLOT_ORDER: dict[str, int] = {slot["id"]: idx for idx, slot in enumerate(SLOTS)}
SLOT_ORDER["constraint"] = len(SLOTS)
SLOT_ORDER["other"] = len(SLOTS) + 1

CATEGORY_LABELS: dict[str, str] = {
    **{slot["id"]: slot["label"] for slot in SLOTS},
    "constraint": "Constraint",
    "other": "Note",
}

ALLOWED_CATEGORIES: set[str] = set(CATEGORY_LABELS.keys())

_VAGUE_GROUPS: list[tuple[str, list[str], str]] = [
    (
        "design",
        [
            "modern",
            "clean",
            "nice",
            "beautiful",
            "attractive",
            "professional",
            "sleek",
            "stylish",
            "minimal",
            "premium",
            "eye-catching",
            "user-friendly",
            "user friendly",
            "easy to use",
            "intuitive",
            "good-looking",
            "high quality",
            "unique",
            "creative",
        ],
        "'{term}' does not say what style or reference to follow.",
    ),
    (
        "deadline",
        [
            "asap",
            "as soon as possible",
            "quickly",
            "quick",
            "soon",
            "urgent",
            "urgently",
            "next week",
            "next month",
            "end of the month",
            "this month",
        ],
        "'{term}' does not give a date.",
    ),
    (
        "features",
        [
            "simple",
            "basic",
            "small",
            "big",
            "a few",
            "several",
            "etc",
            "and so on",
            "and more",
            "similar to",
            "something like",
        ],
        "'{term}' does not say how much is included.",
    ),
    (
        "constraint",
        ["fast"],
        "'{term}' is not measurable.",
    ),
]

_VAGUE_SPECS: list[tuple[str, str, re.Pattern[str], str]] = []
for _cat, _terms, _tmpl in _VAGUE_GROUPS:
    for _term in sorted(_terms, key=len, reverse=True):
        _parts = [re.escape(p) for p in _term.split()]
        _pat = re.compile(r"\b" + r"\s+".join(_parts) + r"\b", flags=re.IGNORECASE)
        _VAGUE_SPECS.append((_cat, _term, _pat, _tmpl))

_PAGES_FOLLOWUP_RE = re.compile(r"^\s+(?:pages?|screens?)\b", flags=re.IGNORECASE)

_NUMBER_WORDS = "one|two|three|four|five|six|seven|eight|nine|ten"
_PAGES_COUNT_RE = re.compile(
    rf"\b(?:\d+|{_NUMBER_WORDS})\s+(?:pages?|screens?)\b",
    flags=re.IGNORECASE,
)

_PAGE_STOP_WORDS = (
    "and|or|for|with|need|want|include|including|like|are|have|has|of|to|in|on|my|our|the|a|an|pages?|screens?"
)
_PAGE_WORD = rf"(?!(?:{_PAGE_STOP_WORDS})\b)[A-Za-z0-9][A-Za-z0-9-]*"
_PAGE_NAME = rf"{_PAGE_WORD}(?:\s+{_PAGE_WORD}){{0,2}}"
_PAGES_LIST_RE = re.compile(
    rf"\b({_PAGE_NAME}(?:\s*,\s*{_PAGE_NAME})*\s*(?:,\s*(?:and|&)|(?:and|&))\s*{_PAGE_NAME}\s+pages?)\b",
    flags=re.IGNORECASE,
)

_MONTHS = (
    "January|February|March|April|May|June|July|August|September|October|November|December|"
    "Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec"
)
_DEADLINE_PATTERNS: list[re.Pattern[str]] = [
    re.compile(
        rf"\b(?:by|before|until|on)\s+(?:\d{{1,2}}\s+(?:{_MONTHS})(?:\s+\d{{4}})?|(?:{_MONTHS})\s+\d{{1,2}}(?:,?\s+\d{{4}})?|\d{{4}}-\d{{2}}-\d{{2}}|\d{{1,2}}[/-]\d{{1,2}}[/-]\d{{2,4}})\b",
        flags=re.IGNORECASE,
    ),
    re.compile(r"\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b"),
    re.compile(
        rf"\b(?:within|in)\s+(?:\d+|{_NUMBER_WORDS})\s+(?:days?|weeks?|months?)\b",
        flags=re.IGNORECASE,
    ),
]

_BUDGET_RE = re.compile(
    r"(?:₹|€|\$|\b(?:Rs\.?|INR|USD|EUR))\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:k|lakh|lakhs|thousand|million|m)\b)?",
    flags=re.IGNORECASE,
)

_CONTENT_OWNER_RE = re.compile(
    r"\b(?:I['’]ll|I\s+will|we['’]ll|we\s+will|I\s+can|we\s+can)\s+(?:provide|send|share|give|supply|write|prepare)\b[^.!?\n;]*",
    flags=re.IGNORECASE,
)

_FEATURE_KEYWORDS: list[str] = [
    "contact form",
    "online ordering",
    "order online",
    "admin panel",
    "notifications",
    "notification",
    "testimonials",
    "appointment",
    "e-commerce",
    "multilingual",
    "newsletter",
    "dashboard",
    "ecommerce",
    "analytics",
    "payments",
    "whatsapp",
    "checkout",
    "payment",
    "sign up",
    "booking",
    "gallery",
    "reviews",
    "signup",
    "search",
    "login",
    "blog",
    "chat",
    "cart",
    "map",
    "seo",
]

_DELIVERABLE_TERMS: list[str] = [
    "web application",
    "online store",
    "landing page",
    "android app",
    "mobile app",
    "web site",
    "ios app",
    "web app",
    "website",
    "portfolio",
    "branding",
    "platform",
    "software",
    "chatbot",
    "system",
    "store",
    "logo",
    "app",
    "api",
]

_PLATFORM_TERMS: list[str] = [
    "mobile-friendly",
    "responsive",
    "android",
    "desktop",
    "mobile",
    "ios",
]

_HOSTING_TERMS: list[str] = ["go live", "hosting", "domain", "deploy"]
_REVISION_TERMS: list[str] = ["revisions", "maintenance", "revision", "support"]


def _overlaps_same_category(
    hits: list[dict[str, Any]],
    category: str,
    start: int,
    end: int,
) -> bool:
    """Return True if [start, end) overlaps an existing hit of the same category."""
    return any(
        h["category"] == category and start < h["end"] and h["start"] < end
        for h in hits
    )


def _clean_text(value: str) -> str:
    """Collapse internal whitespace while preserving word casing."""
    return " ".join(value.split())


def _format_label_value(quote: str) -> str:
    """Normalise extracted quote into a readable brief value without inventing words."""
    cleaned = _clean_text(quote)
    if cleaned.lower() == "api":
        return "API"
    if cleaned.lower() == "seo":
        return "SEO"
    if cleaned.lower() == "ios":
        return "iOS"
    if cleaned.lower() == "ios app":
        return "iOS app"
    if cleaned.lower() == "whatsapp":
        return "WhatsApp"
    if cleaned.isupper():
        return cleaned.capitalize()
    return cleaned[0].upper() + cleaned[1:] if len(cleaned) > 1 else cleaned.upper()


def find_vague_terms(text: str) -> list[dict[str, Any]]:
    """Find vague words or phrases in text with exact spans and reasons."""
    hits: list[dict[str, Any]] = []
    for cat, _term, pattern, template in _VAGUE_SPECS:
        for match in pattern.finditer(text):
            start, end = match.span()
            effective_cat = cat
            if cat == "features" and _term in ("a few", "several"):
                if _PAGES_FOLLOWUP_RE.match(text[end:]):
                    effective_cat = "pages"

            if _overlaps_same_category(hits, effective_cat, start, end):
                continue

            quote = text[start:end]
            term_display = _clean_text(quote)
            hits.append(
                {
                    "start": start,
                    "end": end,
                    "quote": quote,
                    "category": effective_cat,
                    "status": "unclear",
                    "text": quote,
                    "reason": template.format(term=term_display),
                }
            )
    hits.sort(key=lambda h: (h["start"], h["end"]))
    return hits


def _compile_terms_pattern(terms: list[str]) -> re.Pattern[str]:
    """Compile a boundary-aware alternation sorted longest-first."""
    ordered = sorted(terms, key=len, reverse=True)
    parts = [r"\s+".join(re.escape(w) for w in t.split()) for t in ordered]
    return re.compile(r"\b(?:" + "|".join(parts) + r")\b", flags=re.IGNORECASE)


_FEATURE_RE = _compile_terms_pattern(_FEATURE_KEYWORDS)
_DELIVERABLE_RE = _compile_terms_pattern(_DELIVERABLE_TERMS)
_PLATFORM_RE = _compile_terms_pattern(_PLATFORM_TERMS)
_HOSTING_RE = _compile_terms_pattern(_HOSTING_TERMS)
_REVISIONS_RE = _compile_terms_pattern(_REVISION_TERMS)


def find_concrete(text: str) -> list[dict[str, Any]]:
    """Extract concrete (and explicit unclear hosting/revision) signals via regex."""
    hits: list[dict[str, Any]] = []

    def add_hit(
        start: int,
        end: int,
        category: str,
        status: str,
        value_text: str | None = None,
        reason: str | None = None,
    ) -> None:
        if _overlaps_same_category(hits, category, start, end):
            return
        quote = text[start:end]
        hits.append(
            {
                "start": start,
                "end": end,
                "quote": quote,
                "category": category,
                "status": status,
                "text": value_text if value_text is not None else _clean_text(quote),
                "reason": reason,
            }
        )

    # Pages count and pages list
    for match in _PAGES_COUNT_RE.finditer(text):
        add_hit(match.start(), match.end(), "pages", "confirmed")
    for match in _PAGES_LIST_RE.finditer(text):
        add_hit(match.start(1), match.end(1), "pages", "confirmed")

    # Deadlines (longest / contextual patterns first)
    for pattern in _DEADLINE_PATTERNS:
        for match in pattern.finditer(text):
            add_hit(match.start(), match.end(), "deadline", "confirmed")

    # Budget
    for match in _BUDGET_RE.finditer(text):
        add_hit(match.start(), match.end(), "budget", "confirmed")

    # Content responsibility (max 120 chars)
    for match in _CONTENT_OWNER_RE.finditer(text):
        raw_end = min(match.end(), match.start() + 120)
        snippet = text[match.start() : raw_end].rstrip(" ,;:")
        if snippet:
            add_hit(match.start(), match.start() + len(snippet), "content_owner", "confirmed")

    # Features
    for match in _FEATURE_RE.finditer(text):
        add_hit(
            match.start(),
            match.end(),
            "features",
            "confirmed",
            _format_label_value(match.group(0)),
        )

    # Deliverable (first match only)
    deliv_match = _DELIVERABLE_RE.search(text)
    if deliv_match is not None:
        add_hit(
            deliv_match.start(),
            deliv_match.end(),
            "deliverable",
            "confirmed",
            _format_label_value(deliv_match.group(0)),
        )

    # Platform
    for match in _PLATFORM_RE.finditer(text):
        add_hit(
            match.start(),
            match.end(),
            "platform",
            "confirmed",
            _format_label_value(match.group(0)),
        )

    # Hosting & Revisions (explicitly marked unclear per SPEC 6.4)
    for match in _HOSTING_RE.finditer(text):
        add_hit(
            match.start(),
            match.end(),
            "hosting",
            "unclear",
            match.group(0),
            "It is not stated who arranges this.",
        )

    for match in _REVISIONS_RE.finditer(text):
        add_hit(
            match.start(),
            match.end(),
            "revisions",
            "unclear",
            match.group(0),
            "The number of changes or the support period is not stated.",
        )

    hits.sort(key=lambda h: (h["start"], h["end"]))
    return hits


def find_matching_vague_in_quote(category: str, quote: str) -> dict[str, Any] | None:
    """Return the first vague hit matching category inside quote, if any."""
    for hit in find_vague_terms(quote):
        if hit["category"] == category:
            return hit
    return None
