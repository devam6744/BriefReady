import { AlertTriangle, CheckCircle2, HelpCircle, Search } from "lucide-react";

const STATUS_META = {
  confirmed: {
    label: "Confirmed",
    Icon: CheckCircle2,
    badgeClasses: "bg-confirmed-bg text-confirmed-fg border-green-200",
    cardBorder: "border-green-200 border-l-4 border-l-confirmed-fg bg-green-50/30",
  },
  unclear: {
    label: "Unclear",
    Icon: AlertTriangle,
    badgeClasses: "bg-unclear-bg text-unclear-fg border-amber-200",
    cardBorder: "border-amber-200 border-l-4 border-l-unclear-fg bg-amber-50/30",
  },
  missing: {
    label: "Missing",
    Icon: HelpCircle,
    badgeClasses: "bg-missing-bg text-missing-fg border-red-200",
    cardBorder: "border-red-200 border-l-4 border-l-missing-fg bg-red-50/25",
  },
};

const PRIORITY_LABELS = {
  P1: { text: "P1 blocks scope or price", classes: "bg-red-100/80 text-missing-fg border-red-200" },
  P2: { text: "P2 affects delivery", classes: "bg-amber-100/80 text-unclear-fg border-amber-200" },
  P3: { text: "P3 can follow", classes: "bg-slate-100 text-muted border-slate-200" },
};

export default function ItemCard({ item, isActive, onShowInRequest, cardRef }) {
  const meta = STATUS_META[item.status] || STATUS_META.missing;
  const { Icon } = meta;
  const hasQuote =
    item.status !== "missing" &&
    item.source !== "reply" &&
    typeof item.quote_start === "number" &&
    typeof item.quote_end === "number";
  const priorityInfo = item.priority ? PRIORITY_LABELS[item.priority] : null;

  return (
    <article
      ref={cardRef}
      onClick={hasQuote ? () => onShowInRequest(item.id) : undefined}
      className={`rounded-lg border p-4 transition ${meta.cardBorder} ${
        hasQuote ? "cursor-pointer hover:shadow-xs" : ""
      } ${isActive ? "ring-2 ring-primary ring-offset-1" : ""}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClasses}`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{meta.label}</span>
          </span>
          <span className="text-sm font-semibold text-ink">{item.label}</span>
          {item.source === "reply" && (
            <span className="rounded-md border border-primary/30 bg-primary-soft px-2 py-0.5 text-xs font-medium whitespace-nowrap text-primary">
              From reply
            </span>
          )}
        </div>

        {priorityInfo && (
          <span
            className={`rounded-md border px-2 py-0.5 text-xs font-medium ${priorityInfo.classes}`}
          >
            {priorityInfo.text}
          </span>
        )}
      </div>

      <p className="mt-2 text-sm font-medium text-ink">{item.text}</p>

      {item.quote && (
        <p className="mt-2 rounded-md border border-border/80 bg-surface px-3 py-1.5 text-xs text-ink">
          <span className="font-medium text-muted">Client said: </span>
          <span>“{item.quote}”</span>
        </p>
      )}

      {item.reason && (
        <p className="mt-2 text-xs leading-relaxed text-muted">{item.reason}</p>
      )}

      {hasQuote && (
        <div className="mt-2.5 flex justify-end">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onShowInRequest(item.id);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-primary transition hover:bg-primary-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Show in request</span>
          </button>
        </div>
      )}
    </article>
  );
}
