# AI Disclosure

## 1. AI Tools Used

- **Development & Planning:**
  - Antigravity coding agent (implementation, refactoring, test generation, browser verification, and documentation drafts)
  - Claude & ChatGPT (used during Round 1–2 planning)
  - Stitch MCP (UI screen design generation and design tokens in `docs/DESIGN.md`)
- **Runtime AI Service:**
  - Google Gemini REST API (`generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent`) configured via environment variables (`gemini-3.5-flash-lite` primary, `gemini-3.1-flash-lite` fallback)
  - Runtime AI only extracts candidate requirement items with verbatim quotes. All quote verification, vague-word rules, conflict detection, unused-line scanning, brief/checklist/question assembly, and client reconciliation run deterministically in Python and JavaScript.

## 2. Third-Party Libraries (Verified from Environment & Lockfiles)

- **Backend:** `Django==5.2.20`, `djangorestframework==3.18.3`, `django-cors-headers==4.9.0`, `gunicorn==27.0.1`, `python-dotenv==1.2.4`, `requests==2.34.2`, `pytest==9.2.0`, `pytest-django==4.14.0`
- **Frontend:** `react==19.3.1`, `react-dom==19.3.1`, `lucide-react==0.511.0`, `vite==7.3.8`, `tailwindcss==4.3.5`, `@tailwindcss/vite==4.3.5`, `@vitejs/plugin-react==4.7.0`, `vitest==3.2.7`

## 3. Authorship & Originality Confirmation

- Code and tests in this repository were largely generated with AI coding agents and verified with automated tests and browser checks:
  - `TODO(human): Team confirm review and understanding of generated code before final submission.`
- All application code was built specifically for BriefReady using standard libraries and official framework documentation, without copying external project templates or third-party app codebases:
  - `TODO(human): Team confirm zero external templates/code were copied.`
