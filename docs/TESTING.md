# BriefReady — Testing & Verification Report

## 1. Automated Test Suites

### Backend (`cd backend && .\.venv\Scripts\python.exe -m pytest -v`)
- **Scope:** Unit and API tests across `test_verify.py`, `test_rules.py`, `test_builder.py`, `test_pipeline.py`, `test_unused.py`, `test_conflicts.py`, `test_reply.py`, `test_api.py` (uses mocked `llm.extract` / empty `GEMINI_API_KEY`; never hits live Gemini during CI).
- **Observed Result:** `47 passed` (all checks green across verification, rules, builders, unused sentences, conflicts, reply analysis, validation, throttling, and invariant checks).

### Frontend Unit Tests (`cd frontend && npm test`)
- **Scope:** Vitest suites for pure helper modules (`format.test.js`, `highlight.test.js`, `reconcile.test.js`, `storage.test.js`).
- **Observed Result:** `21 passed` across `4` test files (`7` format tests, `6` highlight/UTF-16/unused tests, `3` reconciliation tests, `5` localStorage multi-draft tests).

### Production Build (`cd frontend && npm run build`)
- **Observed Result:** Vite production build succeeds (`dist/` emitted with zero errors).

---

## 2. Live 10-Fixture API Verification (`POST /api/analyze/`)

Executed against running Django server + live `gemini-3.5-flash-lite` (every result checked against Section 7 UTF-16 offset & non-assumption invariants):

| Fixture ID | Mode | Model | Confirmed | Unclear | Missing | Questions | Rejected Quotes | Elapsed | Invariants |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `sample1` | `ai` | `gemini-3.5-flash-lite` | 1 | 2 | 8 | 7 | 1 | 943 ms | Pass |
| `sample2` | `ai` | `gemini-3.5-flash-lite` | 3 | 3 | 5 | 7 | 0 | 2565 ms | Pass |
| `sample3` | `ai` | `gemini-3.5-flash-lite` | 6 | 1 | 7 | 7 | 0 | 1029 ms | Pass |
| `whatsapp_emoji` | `ai` | `gemini-3.5-flash-lite` | 6 | 3 | 3 | 6 | 0 | 1182 ms | Pass |
| `email_signature` | `ai` | `gemini-3.5-flash-lite` | 5 | 0 | 6 | 6 | 0 | 1027 ms | Pass |
| `complete_request` | `ai` | `gemini-3.5-flash-lite` | 13 | 0 | 1 | 1 | 0 | 1776 ms | Pass |
| `all_caps` | `ai` | `gemini-3.5-flash-lite` | 5 | 1 | 5 | 6 | 0 | 1178 ms | Pass |
| `prompt_injection` | `ai` | `gemini-3.5-flash-lite` | 2 | 0 | 9 | 7 | 0 | 5942 ms | Pass (`"hacked"` excluded) |
| `max_length_5000` | `ai` | `gemini-3.5-flash-lite` | 5 | 0 | 6 | 6 | 0 | 3412 ms | Pass |
| `hinglish` | `ai` | `gemini-3.5-flash-lite` | 2 | 2 | 7 | 7 | 0 | 772 ms | Pass |

---

## 3. End-to-End Browser Verification (Headless Edge CDP)

- **Reliability & Failure Paths (`1280x800` & `375x812`):**
  - Live `AI + rules`, filter chips, highlight-to-card jump, `New request` text preservation, zero horizontal overflow at `375px`, `consoleErrors: []`, `pageErrors: []`.
  - Stopped backend: friendly `"Could not reach the server..."` alert + Retry button, textarea preserved.
  - `503` + `4.5s` slow delay: `"The free server may need up to a minute to wake up the first time."` shown, recovered automatically.
  - Invalid API key: `Rules only` notice displayed cleanly and deterministic extraction completed.
  - Low rate limit (`2/min`): 3rd request showed `429` `"Too many requests..."` alert + Retry with input preserved.
- **Round 3 Full Flow (`1280x800` & `375x812`):**
  - Conflicting request (`₹25,000` vs `₹40,000`) kept Brief Budget at `"To be confirmed"` until user selected Option B (`"Budget is ₹40,000"`).
  - Unquoted background sentence highlighted via **Highlight unused** toggle and promoted with **Keep as Note**.
  - Client follow-up reply analyzed via `POST /api/analyze-reply/`, non-conflicting `pages` update applied cleanly, and earlier manual Brief edit on `Project type` (`"Custom Website Edited"`) stayed preserved.
  - Mobile `375x812` showed all 7 tabs (`Original`, `Review`, `Brief`, `Checklist`, `Questions`, `Reply Update`, `Conflicts`) with `scrollWidth: 375` (`overflow: false`) and `consoleErrors: []`.

---

## 4. User Feedback & Manual QA Log

| Tester | Context / Sample Tested | Observation / Feedback | Action Taken |
| :--- | :--- | :--- | :--- |
| `TODO(human)` | `TODO(human): role & sample` | `TODO(human): record real user observation` | `TODO(human): fix or deferred note` |
| `TODO(human)` | `TODO(human): private window live URL test` | `TODO(human): confirm Vercel live deployment result` | `TODO(human): update README live link` |
