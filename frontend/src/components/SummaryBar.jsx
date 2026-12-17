import { AlertOctagon, AlertTriangle, CheckCircle2, FileWarning, FolderOpen, HardDrive, HelpCircle, RotateCcw } from "lucide-react";

const FILTER_CHIPS = [
  {
    status: "confirmed",
    label: "Confirmed",
    Icon: CheckCircle2,
    baseClasses: "bg-confirmed-bg text-confirmed-fg border-green-300/80 hover:bg-green-200/70",
    activeRing: "ring-2 ring-confirmed-fg ring-offset-1",
  },
  {
    status: "unclear",
    label: "Unclear",
    Icon: AlertTriangle,
    baseClasses: "bg-unclear-bg text-unclear-fg border-amber-300/80 hover:bg-amber-200/70",
    activeRing: "ring-2 ring-unclear-fg ring-offset-1",
  },
  {
    status: "missing",
    label: "Missing",
    Icon: HelpCircle,
    baseClasses: "bg-missing-bg text-missing-fg border-red-300/80 hover:bg-red-200/70",
    activeRing: "ring-2 ring-missing-fg ring-offset-1",
  },
];

export default function SummaryBar({
  items,
  mode,
  statusFilter,
  unresolvedConflictsCount = 0,
  unusedCount = 0,
  savedCount = 0,
  draftsOpen = false,
  onToggleDrafts,
  onFilterChange,
  onOpenConflicts,
  onOpenUnused,
  onNewRequest,
}) {
  const counts = {
    confirmed: items.filter((it) => it.status === "confirmed").length,
    unclear: items.filter((it) => it.status === "unclear").length,
    missing: items.filter((it) => it.status === "missing").length,
  };

  function handleChipClick(status) {
    if (!onFilterChange) return;
    onFilterChange(statusFilter === status ? "all" : status);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3.5 sm:px-5">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter items by status">
        {FILTER_CHIPS.map(({ status, label, Icon, baseClasses, activeRing }) => {
          const isActive = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={isActive}
              onClick={() => handleChipClick(status)}
              title={isActive ? "Show all items" : `Filter to ${label} items`}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${baseClasses} ${
                isActive ? activeRing : ""
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {counts[status]} {label}
              </span>
            </button>
          );
        })}

        {statusFilter !== "all" && (
          <button
            type="button"
            onClick={() => onFilterChange("all")}
            className="inline-flex min-h-[44px] items-center rounded-full border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium whitespace-nowrap text-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            All ({items.length})
          </button>
        )}

        {unresolvedConflictsCount > 0 && onOpenConflicts && (
          <button
            type="button"
            onClick={onOpenConflicts}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-orange-300 bg-conflict-bg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-conflict-fg transition hover:bg-orange-200/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{unresolvedConflictsCount} Conflicts</span>
          </button>
        )}

        {unusedCount > 0 && onOpenUnused && (
          <button
            type="button"
            onClick={onOpenUnused}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-slate-300 bg-unused-bg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-unused-fg transition hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <FileWarning className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{unusedCount} Unused</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium whitespace-nowrap text-muted">
          <HardDrive className="h-3.5 w-3.5 shrink-0 text-confirmed-fg" aria-hidden="true" />
          <span>Saved locally</span>
        </span>
        <span className="rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium whitespace-nowrap text-muted">
          {mode === "ai" ? "AI + rules" : "Rules only"}
        </span>
        {savedCount > 0 && onToggleDrafts && (
          <button
            type="button"
            aria-expanded={draftsOpen}
            onClick={onToggleDrafts}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium whitespace-nowrap text-ink transition hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>Drafts ({savedCount})</span>
          </button>
        )}
        <button
          type="button"
          onClick={onNewRequest}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium whitespace-nowrap text-ink transition hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>New request</span>
        </button>
      </div>
    </div>
  );
}
