# BriefReady — Round 3 Design Specification

**Date:** 2026-12-17  
**Approach Selected:** Approach A — Stateless Backend Analysis (`POST /api/analyze/` extended + `POST /api/analyze-reply/`) with Deterministic Client Reconciliation  
**Skills Applied:** Superpowers (`brainstorming`, `writing-plans`), GRAVITAS (`planning: deep`), Matt Pocock (`codebase-design`), UI/UX Pro Max

---

## 1. Intent and Scope

Complete the BriefReady Round 3 submission by shipping the three deferred Round 3 features while keeping the core product invariant intact (**never present an assumption as a fact; only verbatim quoted text can be Confirmed or Unclear; the model only extracts quotes**), and finish all project documentation required for final judging.

### Goals
1. **Unused Lines Highlight**: Detect and surface sentences/lines of the client's request (and reply) that no extracted item quoted, letting the user inspect, keep as a confirmed/unclear note, or dismiss them so nothing is silently dropped.
2. **Conflict Review**: Detect disagreeing concrete claims in `deadline`, `budget`, `pages`, and `content_owner` (either within the initial request or between original request and client reply). Never auto-pick; keep the Brief unresolved (`"To be confirmed"`) until the user explicitly chooses Option A, Option B, or a custom resolution.
3. **Reply Update**: Allow pasting a client's follow-up reply (`POST /api/analyze-reply/`), verify every reply quote (`source: "reply"` with UTF-16 offsets) with full `rules_only` fallback, classify proposals (`resolve`, `conflict`, `clarify`, `add`), and let the user accept/reject each proposal into the live workspace.
4. **Full Documentation & Hardening**: Update `AGENTS.md` for Round 3 scope, update `Footer.jsx` (`Coming in Round 3` -> active Round 3 features), update `README.md`, and complete all `docs/` files (`ARCHITECTURE.md`, `FEATURES.md`, `CHANGES_FROM_PLAN.md`, `ROUND3_IMPROVEMENTS.md`, `AI_DISCLOSURE.md`, `TESTING.md`, `CONTRIBUTIONS.md`) plus gitignored `private-notes/INTERVIEW_GUIDE.md`.

### Non-Goals / Anti-Goals
- Still NO user accounts/login, NO database models or migrations, NO automated email/WhatsApp sending, NO file uploads, NO auto-picking between conflicting client statements.
- Never silently drop user-edited Brief/Checklist/Questions when accepting unrelated reply items.
- Never commit `.env`, `GEMINI_API_KEY`, or `private-notes/`.

---

## 2. Architecture and Module Seams (`codebase-design`)

### Backend Deep Modules (`backend/analysis/`)
1. `unused.py` — **Unused sentence detector**
   - `find_unused_lines(text: str, items: list[dict[str, Any]], source: str = "request") -> list[dict[str, Any]]`
   - Splits `text` into sentence/line spans with exact code-point boundaries, filters trivial greetings/sign-offs/short noise (`< 10` alphanumeric chars), converts item UTF-16 spans or matches against covered spans, and returns uncovered spans with UTF-16 `start`/`end`: `{ "id": "u1", "text": str, "start": int, "end": int, "source": str }`.
2. `conflicts.py` — **Deterministic conflict detector**
   - `detect_conflicts(items: list[dict[str, Any]]) -> list[dict[str, Any]]`
   - Inspects confirmed items across `{"deadline", "budget", "pages", "content_owner"}`. Uses category-specific canonicalizers so equivalent statements (e.g. `"5 page"` and a 5-page list `"Home, Services, Doctors, FAQ and Contact pages"`, or identical normalized values) do **not** emit false conflicts, while genuinely disagreeing claims (different dates/durations, different currency amounts, different page counts/lists, conflicting content owners across clauses/sources) produce `{ "id": "cf1", "category": str, "label": str, "option_a": {...}, "option_b": {...}, "resolved_choice": None, "custom_value": None }`.
3. `reply.py` — **Stateless client reply analyzer**
   - `analyze_reply(original_text: str, current_items: list[dict[str, Any]], reply_text: str) -> dict[str, Any]`
   - Extracts candidate items from `reply_text` via `llm.extract` + `rules.find_vague_terms` + `rules.find_concrete`, verifies every quote against `reply_text` with `verify.locate` + UTF-16 offsets, marks `source: "reply"`, classifies proposals against `current_items` (`resolve`, `conflict`, `clarify`, `add`), detects cross-source conflicts with `conflicts.detect_conflicts`, finds reply `unused_lines`, and supports full `rules_only` fallback.
4. `pipeline.py` & `builder.py` updates:
   - `pipeline.run()` runs `detect_conflicts(final_items)` and `find_unused_lines(normalised, final_items, source="request")`, passes conflicted categories to `build_brief` / `build_checklist` / `build_questions` so conflicted slots never auto-pick a value in the Brief (`status: "unclear"`, `value: "To be confirmed"`, explicit conflict note), and includes `"conflicts"` and `"unused_lines"` in `Result`.
5. `views.py` & `urls.py`:
   - Add `POST /api/analyze-reply/` (`ReplyAnalyzeView`, throttled with `AnalyzeThrottle`, min reply length 5 chars, max 5000 chars, logs counts/timings/error types only).

### Frontend Deep Modules (`frontend/src/`)
1. `lib/highlight.js` — Extend `buildSegments(text, items, unusedLines = [], showUnused = false)` so when `showUnused` is `true`, non-overlapping unused-line spans are tagged `{ text, itemId: null, unusedId: u.id, status: "unused" }`. Quote highlights (`confirmed` / `unclear`) always take precedence over unused highlights.
2. `lib/reconcile.js` — Pure state-reconciliation module:
   - `applyReplyProposal(state, proposal)` -> adds/updates item (`source: "reply"`), resolves matching missing/unclear item, regenerates Brief/Checklist/Questions for affected categories while preserving manual edits on untouched Brief fields.
   - `resolveConflict(state, conflictId, choice, customValue)` -> marks conflict resolved (`"a"`, `"b"`, or `"custom"`), keeps only the chosen confirmed item active for the Brief slot, updates Brief/Checklist/Questions cleanly without wiping unrelated edits.
   - `promoteUnusedLine(state, unusedLine, asStatus)` -> turns an unused line into a quoted `other` (`Note`) confirmed or unclear item and removes it from active unused lines.
3. UI Components (`frontend/src/components/`):
   - `OriginalPanel.jsx`: Toggle button `"Highlight unused lines (N)"` + clickable unused-line highlight spans + quick action bar/drawer to **Keep as Note**, **Flag Unclear**, or **Dismiss**.
   - `ConflictPanel.jsx`: Side-by-side quote comparison cards (`Option A` vs `Option B` with `Original request` / `Client reply` source pills, exact quote, and `Use this` buttons + custom override input).
   - `ReplyPanel.jsx`: Client reply input (`5..5000` chars), `Analyze Reply` CTA (`disabled` + `aria-busy`), preserved reply text on error (`role="alert"` + Retry), `Notice` banner on `rules_only`, and Accept/Reject cards per proposal.
   - `SummaryBar.jsx`, `Tabs.jsx`, `Footer.jsx`, `App.jsx`: Conflicts alert pill + tab badge, Reply Update tab, Unused count chip, updated Footer copy.

---

## 3. UI/UX Pro Max & Accessibility Rules
- Semantic colours in `index.css` (all >= 4.5:1 contrast with icon + label, never colour alone):
  - Conflict: `--color-conflict-fg: #9A3412` on `--color-conflict-bg: #FFEDD5`
  - Unused line: `--color-unused-fg: #475569` on `--color-unused-bg: #F1F5F9` with dotted underline
- Minimum `44px` height on all interactive buttons, tabs, and filter pills; `whitespace-nowrap` on badges/chips; `role="alert"` on reply errors; `prefers-reduced-motion` respected on scroll jumps.

---

## 4. Verification Strategy (GRAVITAS + Superpowers TDD)
- Backend (`pytest`, no live Gemini calls in suite): unit tests for `unused.py`, `conflicts.py`, `reply.py`, updated `pipeline.py` & `builder.py` invariants, and `POST /api/analyze-reply/` HTTP validation/429/fallback tests, plus all existing 33 tests passing.
- Frontend (`vitest` + `npm run build`): pure unit tests for extended `highlight.js` and `reconcile.js`.
- Browser E2E (Edge headless CDP at `1280x800` and `375x812` against local Django + Vite): test Unused Lines toggle + promote/dismiss, Conflict detection + user selection updates Brief, Reply Update -> Accept -> Brief updated, `rules_only` reply fallback, zero console/page errors, zero horizontal overflow.
