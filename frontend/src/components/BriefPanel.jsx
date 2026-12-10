import { AlertTriangle, CheckCircle2, Download, HelpCircle, RotateCcw } from "lucide-react";
import { formatBrief, formatBriefMarkdown } from "../lib/format";
import CopyButton from "./CopyButton";

const BADGES = {
  confirmed: {
    label: "Confirmed",
    Icon: CheckCircle2,
    classes: "bg-confirmed-bg text-confirmed-fg",
  },
  unclear: {
    label: "Unclear",
    Icon: AlertTriangle,
    classes: "bg-unclear-bg text-unclear-fg",
  },
  missing: {
    label: "Missing",
    Icon: HelpCircle,
    classes: "bg-missing-bg text-missing-fg",
  },
};

export default function BriefPanel({
  fields,
  includeQuotes,
  onToggleQuotes,
  onChangeField,
  onReset,
  onCopyResult,
}) {
  function handleDownloadMd() {
    const content = formatBriefMarkdown(fields, includeQuotes);
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "briefready-draft.md";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-ink">Draft brief. Edit before sharing.</h2>
          <label className="mt-2 inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={includeQuotes}
              onChange={(e) => onToggleQuotes(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <span>Include client quotes in copied text</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CopyButton
            label="Copy brief"
            variant="primary"
            getText={() => formatBrief(fields, includeQuotes)}
            onCopyResult={onCopyResult}
          />
          <button
            type="button"
            onClick={handleDownloadMd}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Download .md</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Reset to generated</span>
          </button>
        </div>
      </div>

      <div className="space-y-3.5">
        {fields.map((field) => {
          const badge = BADGES[field.status] || BADGES.missing;
          const { Icon } = badge;
          const isTbc = field.value.trim() === "To be confirmed";
          const rows = Math.max(1, Math.min(6, Math.ceil(field.value.length / 64)));

          return (
            <div key={field.id} className="rounded-lg border border-border bg-surface-subtle p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`brief-${field.id}`}
                  className="text-sm font-semibold text-ink"
                >
                  {field.label}
                </label>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{badge.label}</span>
                </span>
              </div>

              <textarea
                id={`brief-${field.id}`}
                rows={rows}
                value={field.value}
                onChange={(e) => onChangeField(field.id, e.target.value)}
                className={`mt-2 w-full resize-y rounded-lg border px-3 py-2 text-sm leading-relaxed focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  isTbc
                    ? "border-amber-300 bg-unclear-bg/50 font-medium text-unclear-fg"
                    : "border-border bg-surface text-ink"
                }`}
              />

              {field.evidence && field.evidence.length > 0 && (
                <div className="mt-2 space-y-1">
                  {field.evidence.map((quote, idx) => (
                    <p key={idx} className="text-xs text-muted">
                      <span className="font-medium text-confirmed-fg">Client said: </span>
                      <span>“{quote}”</span>
                    </p>
                  ))}
                </div>
              )}

              {field.note && (
                <p className="mt-1.5 text-xs text-unclear-fg">{field.note}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
