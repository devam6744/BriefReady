# Changes From Original Plan

Comparison between the Round 1 / initial Round 2 baseline in `docs/SPEC.md` and the final Round 3 implementation.

| Area | Baseline Plan | Actual Implementation | Reason |
| :--- | :--- | :--- | :--- |
| **Deployment Topology** | Backend on Render + Frontend on Vercel (`VITE_API_BASE_URL` cross-origin) | Added root `vercel.json` using Vercel Services (`frontend/` + `backend/`) with `.vercel.app` allowed host and production same-origin `/api/*` default in `api.js` (while retaining Render instructions in `README.md`) | User requested single-project Vercel hosting for unified deploys and zero CORS configuration; note in-memory rate limits/AI caps reset per serverless container when deployed on Vercel. |
| **Rules-Only Fallback Notice & Daily AI Cap** | Basic Gemini call | Added deterministic `rules_only` fallback with visible Notice banner, retry+fallback model (`gemini-3.1-flash-lite`), and `AI_DAILY_CAP` | Prevents failed demos when free Gemini quota or network connectivity drops. |
| **Windows System TLS Trust Adapter** | Standard `requests.post` | Added `_SystemSSLAdapter` using `ssl.create_default_context()` in `llm.py` while keeping test monkeypatch compatibility | Windows corporate/local root CA certs caused `certifi` bundle SSL verification errors against `googleapis.com`. |
| **Google Fonts Loading** | Optional external Inter font link | Uses local system UI font stack directly in `index.html` and `index.css` (`@fontsource` omitted) | External Google Fonts CDN requests stalled browser `load` events on restricted networks. |
| **Summary Bar Status Filtering & Card Colour Accents** | Non-interactive count badges | Made Confirmed / Unclear / Missing chips in `SummaryBar.jsx` clickable filters with semantic card borders in `ItemCard.jsx` | Requested during UI review to focus quickly on Unclear/Missing decisions on longer requests. |
| **Client-Side Round 3 Reconciliation (`reconcile.js`)** | Server-only rebuilds or deferred editing | Added pure `src/lib/reconcile.js` to apply accepted reply proposals, conflict resolutions, and promoted unused lines while keeping `manuallyEdited` Brief fields intact | Avoids wiping user edits or requiring extra roundtrips when clicking Accept/Use Option in UI. |
| **Reply Minimum Character Length** | Initial request minimum is 15 characters | `POST /api/analyze-reply/` uses a 5-character minimum (`ReplyAnalyzeView`) | Real client replies are often short confirmations such as `"By 25 Jan"` or `"₹50,000"`. |
