import { useMemo } from "react";
import { buildSegments } from "../lib/highlight";

export default function OriginalPanel({
  originalText,
  items,
  activeItemId,
  onSelectSegment,
  segmentRefs,
}) {
  const segments = useMemo(
    () => buildSegments(originalText, items),
    [originalText, items]
  );

  const seenItemIds = new Set();

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <h2 className="text-base font-semibold text-ink">Original request</h2>
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-confirmed-bg ring-1 ring-confirmed-fg/40" />
            <span>Confirmed</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-unclear-bg ring-1 ring-unclear-fg/40" />
            <span>Unclear</span>
          </span>
        </div>
      </div>

      <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-ink">
        {segments.map((seg, idx) => {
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

      <p className="mt-4 border-t border-border pt-3 text-xs text-muted">
        Click any highlighted quote to jump to its review card.
      </p>
    </div>
  );
}
