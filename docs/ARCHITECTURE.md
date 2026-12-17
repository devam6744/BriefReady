# BriefReady — System Architecture

BriefReady is a stateless client-request analysis workspace built with **React + Vite + Tailwind CSS** on the frontend and **Django + Django REST Framework** on the backend, assisted by the **Google Gemini REST API**.

## 1. High-Level Components

- **Frontend (`frontend/src/`)**: Single-page React application with no router or database persistence. Holds active analysis items, edited Brief fields, Checklist entries, Questions, Conflicts, Unused Lines, and Client Reply state in memory.
  - `api.js`: Fetch wrapper (`GET /api/health/`, `POST /api/analyze/`, `POST /api/analyze-reply/`) with 100s `AbortController`, 6s cold-start notice callback, and 1 automatic retry after 3s on network or `502`/`503`/`504` responses.
  - `lib/highlight.js`: Partitions text cleanly by UTF-16 code units, assigning each span to the shortest covering Confirmed/Unclear item (or Unused sentence when enabled).
  - `lib/reconcile.js`: Pure deterministic state reconciler applying accepted reply proposals, conflict resolutions, and promoted unused lines while preserving manual user edits.
  - `lib/format.js` & `lib/clipboard.js`: Plain-text / Markdown export formatters and clipboard copy with `execCommand` fallback.
- **Backend (`backend/analysis/`)**: Stateless Django REST API with no ORM models or database tables (`sqlite` entry kept unused; no auth/sessions/admin apps installed).
  - `llm.py`: Direct `requests` HTTP client against Gemini `generateContent` (`x-goog-api-key`, `temperature: 0`, `responseMimeType: "application/json"`, OS system SSL context adapter), wrapped with random per-call request delimiters, model retry + fallback switching, and an in-memory UTC `AI_DAILY_CAP`.
  - `verify.py`: Case- and whitespace-tolerant verbatim quote locator (`locate`) plus Python-index-to-UTF-16 (`to_utf16`) offset conversion so JavaScript `.slice()` aligns even around emoji.
  - `rules.py`: Deterministic vague-term patterns, concrete regex extractors, and fixed 11-slot taxonomy (`deliverable` through `revisions`).
  - `unused.py`: Sentence/line splitter (`find_unused_lines`) excluding trivial greetings/signatures and returning uncovered spans with UTF-16 offsets.
  - `conflicts.py`: Category canonicalizer (`detect_conflicts`) flagging disagreeing concrete claims in `deadline`, `budget`, `pages`, and `content_owner` without auto-picking.
  - `pipeline.py` & `reply.py`: Extraction + verification + merge pipelines for initial requests (`POST /api/analyze/`) and follow-up client replies (`POST /api/analyze-reply/`).
  - `builder.py` & `checklist.py`: Pure template builders for Draft Brief fields, grouped Checklist entries, and up to 7 prioritised Questions.
  - `throttles.py` & `errors.py`: Per-IP `LocMemCache` rate throttling (`AnalyzeThrottle`, `NUM_PROXIES = 1`) and uniform JSON error formatting.

## 2. Request & Reply Data Flow

```mermaid
flowchart TD
    UI[React Workspace] -->|POST /api/analyze/| V1[AnalyzeView]
    V1 --> PIPE[pipeline.run]
    PIPE --> LLM[llm.extract + verify.locate]
    PIPE --> RULES[rules.find_vague_terms + find_concrete]
    LLM --> MERGE[Merge + Slots + Wording Guard]
    RULES --> MERGE
    MERGE --> CF[conflicts.detect_conflicts]
    MERGE --> UN[unused.find_unused_lines]
    MERGE --> BUILD[builder.py + checklist.py]
    CF --> BUILD
    BUILD -->|JSON Result| UI

    UI -->|POST /api/analyze-reply/| V2[ReplyAnalyzeView]
    V2 --> REP[reply.analyze_reply]
    REP --> LLM
    REP --> RULES
    REP --> CF
    REP --> UN
    REP -->|Proposals + Conflicts| REC[reconcile.js in Browser]
    REC --> UI
```

## 3. Core Technical Decisions and Rationale

| Decision | Reason |
| :--- | :--- |
| **AI only extracts; code builds Brief/Checklist/Questions** | Guarantees BriefReady never invents deliverables, dates, or budgets not explicitly quoted by the client. |
| **Verbatim quote verification + UTF-16 offsets** | Drops any hallucinated or paraphrased AI quote (`rejected_quotes`) and ensures JS highlighting matches Python positions accurately around emoji. |
| **Automatic `rules_only` fallback** | Keeps the app functional with deterministic regex rules whenever the Gemini key is missing, capped, rate-limited, or unreachable. |
| **No database or user accounts** | Judges and freelancers can use the app immediately with zero sign-in, and pasted client messages are never stored or logged. |
| **Conflicts never auto-pick** | Conflicting statements in `deadline`, `budget`, `pages`, or `content_owner` keep the Brief field at `"To be confirmed"` until the human explicitly chooses. |
| **Client-side pure reconciliation (`reconcile.js`)** | Accepting reply items or resolving conflicts updates Brief/Checklist/Questions in 0 ms without overwriting manual edits the user already made. |
| **Rate limit + UTC daily cap + input cap** | Protects free hosting and Gemini quota (`MAX_INPUT_CHARS=5000`, `RATE_LIMIT=30/hour`, `AI_DAILY_CAP=300`). |
| **Vercel Services (`vercel.json`) + Render/Vercel option** | Supports single-domain atomic deployment on Vercel (`frontend/` + `backend/` WSGI) with no CORS setup, while also supporting Render + Vercel split deployment. |

## 4. Libraries, Models, and Services Used

Verified against `backend/.venv` and `frontend/package-lock.json`:

### Backend (Python 3.14.0)
- `Django==5.2.20` — HTTP routing, settings, security middleware
- `djangorestframework==3.18.3` — JSON API views, throttling, exception handling
- `django-cors-headers==4.9.0` — Cross-origin headers for local dev / split hosting
- `gunicorn==27.0.1` — Production WSGI server option (Render)
- `python-dotenv==1.2.4` — Environment variable loading
- `requests==2.34.2` — Direct Gemini REST API calls
- `pytest==9.2.0` & `pytest-django==4.14.0` — Automated backend unit & API tests

### Frontend
- `react==19.3.1` & `react-dom==19.3.1` — UI rendering
- `lucide-react==0.511.0` — Accessible SVG icons
- `vite==7.3.8` & `@vitejs/plugin-react==4.7.0` — Dev server & production bundler
- `tailwindcss==4.3.5` & `@tailwindcss/vite==4.3.5` — Utility CSS & `@theme` tokens
- `vitest==3.2.7` — Unit tests for pure frontend helpers

### External Services
- **Google Gemini REST API** (`generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent`, default `gemini-3.5-flash-lite`, fallback `gemini-3.1-flash-lite`)
- **Vercel** (Production hosting via `vercel.json` Services; Stitch MCP used during UI design phase)
