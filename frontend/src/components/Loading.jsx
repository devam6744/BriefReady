import { Clock, Loader2 } from "lucide-react";

export default function Loading({ isSlow }) {
  return (
    <section
      aria-live="polite"
      aria-busy="true"
      className="mx-auto max-w-2xl rounded-xl border border-border bg-surface p-6 sm:p-8"
    >
      <div className="flex items-center gap-3">
        <Loader2
          className="h-6 w-6 shrink-0 animate-spin text-primary motion-reduce:animate-none"
          aria-hidden="true"
        />
        <h2 className="text-xl font-semibold tracking-tight text-ink">
          Analyzing your client&apos;s request...
        </h2>
      </div>

      <ul className="mt-5 space-y-2.5 text-sm text-muted">
        <li className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
          <span>Normalising request text</span>
        </li>
        <li className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-primary/60" aria-hidden="true" />
          <span>Checking confirmed quotes &amp; vague wording</span>
        </li>
        <li className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-slate-300" aria-hidden="true" />
          <span>Building brief, checklist &amp; client questions</span>
        </li>
      </ul>

      {isSlow && (
        <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-300/80 bg-unclear-bg px-4 py-3 text-sm text-unclear-fg">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>The free server may need up to a minute to wake up the first time.</p>
        </div>
      )}

      <div className="mt-6 space-y-3" aria-hidden="true">
        <div className="h-4 w-3/4 rounded bg-slate-100" />
        <div className="h-4 w-full rounded bg-slate-100" />
        <div className="h-4 w-2/3 rounded bg-slate-100" />
      </div>
    </section>
  );
}
