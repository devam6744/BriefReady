import { AlertTriangle, CheckCircle2, HelpCircle, RotateCcw } from "lucide-react";

export default function SummaryBar({ items, mode, onNewRequest }) {
  const confirmedCount = items.filter((it) => it.status === "confirmed").length;
  const unclearCount = items.filter((it) => it.status === "unclear").length;
  const missingCount = items.filter((it) => it.status === "missing").length;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3.5 sm:px-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-confirmed-bg px-3 py-1 text-xs font-medium text-confirmed-fg">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{confirmedCount} Confirmed</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-unclear-bg px-3 py-1 text-xs font-medium text-unclear-fg">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{unclearCount} Unclear</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-missing-bg px-3 py-1 text-xs font-medium text-missing-fg">
          <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{missingCount} Missing</span>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <span className="rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted">
          {mode === "ai" ? "AI + rules" : "Rules only"}
        </span>
        <button
          type="button"
          onClick={onNewRequest}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>New request</span>
        </button>
      </div>
    </div>
  );
}
