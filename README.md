# BriefReady

Turn messy client project requests into a clear, quote-verified brief, deliverables checklist, and prioritised client questions — without guessing or inventing details.

- **Live App:** `TODO(human): Add public production URL after deploying.`
- **Built for:** TryHackingMe Hackathon (Round 2: *The Build*), Team **Claude Blooded**

---

## What and Why

Freelancers and small product teams regularly receive short, ambiguous client messages such as *"Build a modern website quickly."* Without clear scope, teams risk silent assumptions, missed deliverables, and unpaid rework.

BriefReady enforces one strict rule: **never present an assumption as a fact.**
- Only text **quoted verbatim** from the client's pasted request can appear as **Confirmed** or **Unclear**.
- The AI model (`gemini-3.5-flash-lite` by default) only extracts candidate points with exact substrings.
- Deterministic Python code verifies every quote against the normalised request (`quote_start` / `quote_end` in UTF-16 code units), detects vague wording, flags missing project decisions, and builds the **Draft Brief**, **Deliverables Checklist**, and **Client Questions (max 7)** purely from templates.
- If the AI service is unavailable, rate-limited, or unconfigured, BriefReady automatically falls back to deterministic **rules-only** mode with a visible notice.

---

## Core Features

- **Request Input:** Textarea (15–5,000 characters), live counter, 3 realistic sample requests, `Ctrl/Cmd+Enter` shortcut, and explicit privacy notice.
- **Quote-Verified Highlighting:** Side-by-side **Original request** panel highlighting Confirmed (solid underline, green) and Unclear (dashed underline, amber) spans; clicking any highlight scrolls to its review card and vice versa.
- **Review Panel with Status Filters:** Items grouped into **Confirmed**, **Unclear**, and **Missing** with exact client quote, reason, priority (`P1`/`P2`/`P3`), and clickable status filter chips in the summary bar.
- **Editable Outputs & One-Click Copy:**
  - **Brief:** Editable fields with `"To be confirmed"` for unresolved/conflicted decisions, optional client quotes in copy output, Reset button, and `.md` download.
  - **Checklist:** Checkable and editable deliverables, agreed items, and decisions needed, plus add/delete entries.
  - **Questions:** Up to 7 prioritised questions quoting the client's vague or conflicting phrases, editable/addable, with **Copy questions** and **Copy message to client**.
- **Round 3 Decision-Safety Workflows:**
  - **Unused Lines Highlight:** Toggle dotted highlights on unquoted sentences in the request and promote any missed detail (`Keep as Note`, `Flag Unclear`, or `Dismiss`).
  - **Conflict Review:** Detects disagreeing dates, budgets, page counts, or content owners (within a request or against a reply) and shows both quotes side-by-side without auto-picking.
  - **Reply Update:** Paste a client's follow-up reply (`POST /api/analyze-reply/`) to extract verified proposals (`source: "reply"`), accept updates cleanly into Brief/Checklist/Questions, or review conflicts.
  - **Multi-Project Browser Drafts (`localStorage`):** Auto-saves up to 15 client projects locally in this browser (including edits, conflicts, and replies) so refreshing or waiting overnight for a client reply preserves work with zero server storage.
- **Reliability & Privacy Guardrails:** Stateless backend (no database, no accounts, pasted text never logged or stored), IP rate limiting, UTC daily AI call cap, single automatic retry on network/502/503/504 errors, cold-start wait notice, and `rules_only` fallback.

---

## Architecture

```mermaid
flowchart LR
    U[Browser / React + Vite UI] -->|GET /api/health/| API[Django REST API]
    U -->|POST /api/analyze/| API
    API --> NORM[Normalise + Length Validation]
    NORM --> RULES[rules.py: Vague & Concrete Regex]
    NORM --> LLM[llm.py: Gemini REST API]
    LLM -->|Candidate Items| VERIFY[verify.py: Quote Locator & UTF-16 Offsets]
    LLM -->|AIUnavailable| FALLBACK[Rules-Only Fallback + Notice]
    RULES --> MERGE[pipeline.py: Merge, Slots, Priority Sort]
    VERIFY --> MERGE
    FALLBACK --> MERGE
    MERGE --> BUILD[builder.py + checklist.py: Brief, Checklist, Questions]
    BUILD -->|JSON Result| U
```

---

## Local Setup

### 1. Backend (Django 5 + DRF)

**Windows (PowerShell):**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Edit backend\.env if you want to add GEMINI_API_KEY (leave empty for rules-only mode)
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py runserver 8000
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py check
python manage.py runserver 8000
```

### 2. Frontend (React + Vite + Tailwind CSS)

```bash
cd frontend
npm install
# Optional: create frontend/.env from .env.example if customizing VITE_API_BASE_URL or VITE_USE_MOCK
npm run dev
```

Open `http://localhost:5173`. The header status badge should change from `Checking...` to `Server ready`.

### 3. Manual AI Verification Script (Optional)

Run the 3 core samples against live Gemini (requires `GEMINI_API_KEY` in `backend/.env`):
```powershell
backend\.venv\Scripts\python.exe backend\scripts\try_ai.py
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `DJANGO_SECRET_KEY` | Yes (prod) | Dev fallback only when `DJANGO_DEBUG=true` | Django cryptographic secret key |
| `DJANGO_DEBUG` | No | `false` | Set `true` locally; must be `false` in production |
| `ALLOWED_HOSTS` | No | `localhost,127.0.0.1,.onrender.com,.vercel.app` | Comma-separated additional allowed hostnames |
| `CORS_ALLOWED_ORIGINS` | Split deploy | `http://localhost:5173` (when debug) | Comma-separated allowed frontend origins with scheme |
| `GEMINI_API_KEY` | No | `""` | Google Gemini API key; empty runs in `rules_only` mode |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Primary Gemini REST model ID |
| `GEMINI_FALLBACK_MODEL` | No | `gemini-3.1-flash-lite` | Fallback Gemini model ID on 429/404/401/403 |
| `GEMINI_TIMEOUT_SECONDS` | No | `30` | Per-request timeout for Gemini REST calls |
| `AI_DAILY_CAP` | No | `300` | In-memory UTC daily cap on Gemini HTTP calls |
| `MAX_INPUT_CHARS` | No | `5000` | Maximum allowed pasted request length |
| `RATE_LIMIT` | No | `30/hour` | DRF IP throttle rate for `POST /api/analyze/` |

### Frontend (`frontend/.env`)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Split deploy | `http://localhost:8000` (dev), `""` (prod build) | Backend origin URL without trailing slash |
| `VITE_USE_MOCK` | No | `false` | `true` serves offline `src/mock/sample1.json`; keep `false` in production |
| `VITE_REPO_URL` | No | `""` | Optional public GitHub URL linked in the footer |

---

## API Reference

All URLs require a trailing slash. No database models or authentication are used.

- `GET /api/health/`
  - Response (`200`): `{"status":"ok","ai_configured":bool,"model":string|null,"version":"1.0"}`
- `POST /api/analyze/`
  - Request body: `{"text": "<15..5000 characters>"}`
  - Response (`200`): `{ mode, notice, original_text, items, brief, checklist, questions, conflicts, unused_lines, meta }`
  - Error (`400` / `429` / `500`): `{"error":{"code":"invalid_input"|"rate_limited"|"server_error","message":string,"retry_after"?:int}}`
- `POST /api/analyze-reply/`
  - Request body: `{"original_text": string, "current_items": [Item], "reply_text": "<5..5000 characters>"}`
  - Response (`200`): `{ mode, notice, reply_text, proposals, conflicts, unused_lines, meta }`
  - Error (`400` / `429` / `500`): same uniform error contract

---

## Running Tests and Build

```powershell
# Backend unit + API tests (47 tests; never calls live Gemini)
cd backend
.\.venv\Scripts\python.exe -m pytest

# Frontend helper unit tests (16 tests) + production build
cd ..\frontend
npm test
npm run build
```

---

## Deployment

### Option A: Single-Project Full-Stack on Vercel (via `vercel.json`)

The root [vercel.json](vercel.json) configures **Vercel Services** (`frontend/` as Vite static app + `backend/` as Django WSGI Python function) so both UI and `/api/*` live on one `.vercel.app` domain with no CORS configuration needed.

1. Go to **Vercel → Add New Project** and import this GitHub repository (keep **Root Directory** at repository root `./`, where `vercel.json` lives).
2. In **Project Settings → Environment Variables**, add:
   - `DJANGO_SECRET_KEY`: generate a long random string (`python -c "import secrets; print(secrets.token_urlsafe(50))"`)
   - `DJANGO_DEBUG`: `false`
   - `GEMINI_API_KEY`: your Google AI Studio Gemini API key
   - `GEMINI_MODEL`: `gemini-3.5-flash-lite`
   - `GEMINI_FALLBACK_MODEL`: `gemini-3.1-flash-lite`
   - Optional: `RATE_LIMIT=30/hour`, `AI_DAILY_CAP=300`, `VITE_REPO_URL=<repo-url>`
   - Leave `VITE_API_BASE_URL` unset (or empty) so production requests use same-origin `/api/*`, and ensure `VITE_USE_MOCK` is unset or `false`.
3. Deploy and ensure **Vercel Authentication / Deployment Protection** is disabled for visitors/judges (or test the **Production URL** in a private/incognito window with no Vercel sign-in).
4. **Verify in a private window:**
   - Page loads without login and the header badge reaches **Server ready**.
   - Click **Vague website** → **Analyze Request** → **Confirmed**, **Unclear**, and **Missing** items appear; clicking a quote highlights its card.

### Option B: Split Deployment (Render Backend + Vercel Frontend)

If you prefer a persistent single-process backend for in-memory rate limits and daily caps:
1. **Render (Web Service, Free plan):**
   - Root Directory: `backend`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `gunicorn config.wsgi:application --workers 1 --threads 4 --timeout 120 --bind 0.0.0.0:$PORT`
   - Set backend env vars above (`CORS_ALLOWED_ORIGINS` = your Vercel URL).
2. **Vercel (Frontend only):**
   - Delete or ignore root `vercel.json`, set Root Directory to `frontend`, Framework `Vite`, Build `npm run build`, Output `dist`, and set `VITE_API_BASE_URL` to your Render URL (no trailing slash).
3. Update `CORS_ALLOWED_ORIGINS` on Render after getting the production Vercel URL and redeploy.

---

## Current Limitations

- **No server storage or accounts:** Drafts auto-save only inside the user's browser (`localStorage`, capped at 15 projects); the server never writes client text to disk or a database.
- **In-memory rate limiting & AI cap:** When deployed on serverless functions (Option A), `LocMemCache` throttles and the daily AI call counter are scoped per warm container instance rather than shared globally.
- **AI-assisted extraction:** Model output may miss implied details or quote phrasing imperfectly; deterministic code verifies every quote and falls back to rules-only mode whenever needed.
