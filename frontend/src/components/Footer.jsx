import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

const REPO_URL = (import.meta.env.VITE_REPO_URL || "").trim();

export default function Footer() {
  const [howOpen, setHowOpen] = useState(false);

  return (
    <footer className="mt-12 border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 text-sm text-muted sm:px-6 lg:px-8">
        <p className="text-xs sm:text-sm">
          AI-assisted draft. Quotes are checked by code, but always review before sharing.
          Not a legal contract.
        </p>

        <div className="rounded-lg border border-border bg-surface-subtle">
          <button
            type="button"
            aria-expanded={howOpen}
            onClick={() => setHowOpen((prev) => !prev)}
            className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-sm font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span>How it works</span>
            {howOpen ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            )}
          </button>
          {howOpen && (
            <ol className="grid gap-3 border-t border-border px-4 py-3.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <li>
                <span className="font-semibold text-ink">1. Paste the request</span>
                <p className="mt-0.5 text-muted">Drop any chat, WhatsApp message, or email.</p>
              </li>
              <li>
                <span className="font-semibold text-ink">2. We check every detail</span>
                <p className="mt-0.5 text-muted">See what is stated, vague, or missing with exact quotes.</p>
              </li>
              <li>
                <span className="font-semibold text-ink">3. Edit brief &amp; checklist</span>
                <p className="mt-0.5 text-muted">Refine unresolved fields and deliverables inline.</p>
              </li>
              <li>
                <span className="font-semibold text-ink">4. Send client questions</span>
                <p className="mt-0.5 text-muted">Copy up to 7 prioritised questions in one click.</p>
              </li>
            </ol>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <p>
            <span className="font-medium text-ink">Coming in Round 3:</span>{" "}
            Reply Update · Conflict Review · Unused Lines Highlight
          </p>
          {REPO_URL && (
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center font-medium text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Source repository
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
