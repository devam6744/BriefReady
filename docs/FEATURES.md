# BriefReady — Feature Status

Every Round 2 (P0/P1) and Round 3 feature implemented and verified in this repository.

## Core Features (Round 2 P0)

| ID | Feature | Status | Notes |
| :--- | :--- | :--- | :--- |
| F1 | Request input (`textarea`, live counter, 15–5000 chars, 3 samples, privacy note) | **Done** | Implemented in `RequestInput.jsx` and `samples.js`. |
| F2 | Analyze call (loading view, 6s cold-start message, friendly error + retry, header server status chip) | **Done** | Implemented in `api.js`, `Loading.jsx`, `ServerStatus.jsx`, `App.jsx`. |
| F3 | Summary bar (Confirmed/Unclear/Missing clickable filter chips, mode badge, New request button) | **Done** | Implemented in `SummaryBar.jsx`. |
| F4 | Original panel (`pre-wrap`, green/amber quote highlights, bi-directional click-scroll) | **Done** | Implemented in `OriginalPanel.jsx` and `lib/highlight.js`. |
| F5 | Review panel (grouped cards with status icon+label, quote, reason, P1/P2/P3 priority) | **Done** | Implemented in `ReviewPanel.jsx` and `ItemCard.jsx`. |
| F6 | Brief panel (editable fields, `"To be confirmed"` highlight, evidence quotes, quote toggle, copy, reset) | **Done** | Implemented in `BriefPanel.jsx` and `lib/format.js`. |
| F7 | Checklist panel (grouped Deliverables/Agreed/Decisions, checkable, inline edit, add/delete, copy) | **Done** | Implemented in `ChecklistPanel.jsx`. |
| F8 | Questions panel (max 7 prioritised, editable, add/delete, Copy questions, Copy message to client) | **Done** | Implemented in `QuestionsPanel.jsx`. |
| F9 | Backend pipeline (AI extraction, verbatim quote verification, vague/concrete rules, slot builders) | **Done** | Implemented in `llm.py`, `verify.py`, `rules.py`, `pipeline.py`, `builder.py`, `checklist.py`. |
| F10 | Rules-only automatic fallback + visible Notice banner when AI is unavailable | **Done** | Tested with empty/invalid API keys and offline AI simulation. |
| F11 | Reliability (input validation, IP rate limit, UTC daily AI cap, 100s timeout, 3s auto-retry, `/api/health/`) | **Done** | Implemented in `views.py`, `throttles.py`, `errors.py`, `api.js`. |
| F12 | Responsible-design UI (privacy notice, AI-assisted disclaimer, plain-text rendering, no request storage) | **Done** | Zero `dangerouslySetInnerHTML`/`innerHTML`; logs contain no pasted text or quotes. |
| F13 | Responsive layout (`>=1024px` split view, `<1024px` WAI-ARIA tabs with keyboard nav, Vitest helper tests) | **Done** | Tested at `1280px` and `375px` viewports. |
| F14 | Footer (disclaimer, collapsible 4-step "How it works", feature list, optional repo link) | **Done** | Implemented in `Footer.jsx`. |
| F15 | Documentation and deployment configuration | **Done** | `README.md`, `vercel.json`, and `docs/*` complete. |

## Priority P1 Enhancements

| Feature | Status | Notes |
| :--- | :--- | :--- |
| `Ctrl/Cmd+Enter` submits analysis | **Done** | Implemented in `RequestInput.jsx`. |
| Download brief as `.md` file | **Done** | Implemented via `formatBriefMarkdown` + Blob download in `BriefPanel.jsx`. |

## Round 3 Improvements (Completed)

| Improvement | Status | Notes |
| :--- | :--- | :--- |
| **Unused Lines Highlight** | **Done** | `unused.py` detects unquoted non-trivial sentences with UTF-16 spans; `OriginalPanel.jsx` adds toggle highlight + Keep as Note / Flag Unclear / Dismiss actions. |
| **Conflict Review** | **Done** | `conflicts.py` detects disagreements across `deadline`, `budget`, `pages`, and `content_owner` without auto-picking; `ConflictPanel.jsx` renders side-by-side choices and updates Brief via `reconcile.js`. |
| **Reply Update** | **Done** | `POST /api/analyze-reply/` (`reply.py`) verifies follow-up client reply quotes (`source: "reply"`), flags cross-source conflicts, supports `rules_only` fallback, and applies accepted updates in `ReplyPanel.jsx`. |
| **Multi-Project Browser Drafts (`localStorage`)** | **Done** | Auto-saves up to 15 client drafts locally in browser `localStorage` (`lib/storage.js` + `SavedDraftsPanel.jsx`), surviving page refreshes and allowing resuming a client project when a reply arrives later (zero server storage). |

## Intentionally Out of Scope

Accounts/login, database models or saved project history, client portals, automated email/WhatsApp sending, file uploads, payments, price estimation, translations, dark mode, analytics tracking.
