import { useMemo } from "react";
import { Check, Eye, EyeOff, Flag, X } from "lucide-react";
import { buildSegments } from "../lib/highlight";

export default function OriginalPanel({
  originalText,
  items,
  unusedLines = [],
  showUnused = false,
  onToggleUnused,
  activeItemId,
  activeUnusedId,
  onSelectSegment,
  onSelectUnused,
  onPromoteUnused,
  onDismissUnused,
  segmentRefs,
}) {
  const segments = useMemo(
    () => buildSegments(originalText, items, unusedLines, showUnused, "request"),
    [originalText, items, unusedLines, showUnused]
  );

  const seenItemIds = new Set();
  const activeUnused = unusedLines.find((u) => u.id === activeUnusedId) || null;

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <h2 className="text-base font-semibold text-ink">Original request</h2>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <span className="h-2.5 w-2.5 rounded-xs bg-confirmed-bg ring-1 ring-confirmed-fg/40" />
            <span>Confirmed</span>
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <span className="h-2.5 w-2.5 rounded-xs bg-unclear-bg ring-1 ring-unclear-fg/40" />
            <span>Unclear</span>
          </span>
          {showUnused && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-xs bg-unused-bg ring-1 ring-unused-fg/40" />
              <span>Unused</span>
            </span>
          )}
        </div>
      </div>

      {unusedLines.length > 0 && onToggleUnused && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2">
          <span className="text-xs text-muted">
            {unusedLines.length} unquoted {unusedLines.length === 1 ? "line" : "lines"} not linked to any brief item
          </span>
          <button
            type="button"
            aria-pressed={showUnused}
            onClick={onToggleUnused}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              showUnused
                ? "border-primary bg-primary-soft text-primary"
                : "border-border bg-surface text-ink hover:bg-surface-subtle"
            }`}
          >
            {showUnused ? (
              <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>
              {showUnused ? "Hide" : "Highlight"} unused ({unusedLines.length})
            </span>
          </button>
        </div>
      )}

      <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-ink">
        {segments.map((seg, idx) => {
          if (seg.status === "unused" && seg.unusedId) {
            const isUnusedActive = seg.unusedId === activeUnusedId;
            return (
              <button
                key={`unused-${seg.unusedId}-${idx}`}
                type="button"
                onClick={() => onSelectUnused && onSelectUnused(seg.unusedId)}
                className={`inline cursor-pointer rounded-xs bg-unused-bg px-0.5 text-left text-unused-fg underline decoration-dotted decoration-2 underline-offset-4 transition hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isUnusedActive ? "ring-2 ring-primary ring-offset-1" : ""
                }`}
              >
                {seg.text}
              </button>
            );
          }

          if (!seg.itemId) {
            return <span key={idx}>{seg.text}</span>;
          }

          const isFirstForItem = !seenItemIds.has(seg.itemId);
          if (isFirstForItem) {
            seenItemIds.add(seg.itemId);
          }

          const isActive = seg.itemId === activeItemId;
          const colorClasses =
            seg.status === "confirmed"
              ? "bg-confirmed-bg text-confirmed-fg underline decoration-solid decoration-2 underline-offset-4 hover:bg-green-200/80"
              : "bg-unclear-bg text-unclear-fg underline decoration-dashed decoration-2 underline-offset-4 hover:bg-amber-200/80";

          return (
            <button
              key={`${seg.itemId}-${idx}`}
              type="button"
              ref={(el) => {
                if (isFirstForItem && segmentRefs?.current) {
                  segmentRefs.current[seg.itemId] = el;
                }
              }}
              onClick={() => onSelectSegment(seg.itemId)}
              className={`inline cursor-pointer rounded-xs px-0.5 text-left font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${colorClasses} ${
                isActive ? "ring-2 ring-primary ring-offset-1" : ""
              }`}
            >
              {seg.text}
            </button>
          );
        })}
      </p>

      {showUnused && activeUnused && (
        <div
          role="region"
          aria-label="Selected unused line actions"
          className="mt-4 rounded-lg border border-border bg-unused-bg p-3 text-xs"
        >
          <p className="font-semibold text-ink">Unquoted line:</p>
          <p className="mt-1 text-unused-fg">“{activeUnused.text}”</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onPromoteUnused && onPromoteUnused(activeUnused, "confirmed")}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-confirmed-fg px-3 py-1.5 text-xs font-medium text-white transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Keep as Note</span>
            </button>
            <button
              type="button"
              onClick={() => onPromoteUnused && onPromoteUnused(activeUnused, "unclear")}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-unclear-fg px-3 py-1.5 text-xs font-medium text-white transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Flag Unclear</span>
            </button>
            <button
              type="button"
              onClick={() => onDismissUnused && onDismissUnused(activeUnused.id)}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Dismiss</span>
            </button>
          </div>
        </div>
      )}

      <p className="mt-4 border-t border-border pt-3 text-xs text-muted">
        Click any highlighted quote to jump to its review card.
      </p>
    </div>
  );
}
