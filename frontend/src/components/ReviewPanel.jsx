import { AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";
import ItemCard from "./ItemCard";

const GROUPS = [
  {
    status: "confirmed",
    title: "Confirmed",
    Icon: CheckCircle2,
    headerClasses: "text-confirmed-fg",
    countClasses: "bg-confirmed-bg text-confirmed-fg",
  },
  {
    status: "unclear",
    title: "Unclear",
    Icon: AlertTriangle,
    headerClasses: "text-unclear-fg",
    countClasses: "bg-unclear-bg text-unclear-fg",
  },
  {
    status: "missing",
    title: "Missing",
    Icon: HelpCircle,
    headerClasses: "text-missing-fg",
    countClasses: "bg-missing-bg text-missing-fg",
  },
];

export default function ReviewPanel({
  items,
  statusFilter,
  onClearFilter,
  activeItemId,
  onShowInRequest,
  itemRefs,
}) {
  const visibleGroups =
    statusFilter === "all"
      ? GROUPS
      : GROUPS.filter((g) => g.status === statusFilter);

  return (
    <div className="space-y-6">
      {statusFilter !== "all" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-xs">
          <span className="font-medium text-ink">
            Showing <span className="capitalize">{statusFilter}</span> items only
          </span>
          <button
            type="button"
            onClick={onClearFilter}
            className="min-h-[44px] px-2 font-semibold text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Show all ({items.length})
          </button>
        </div>
      )}

      {visibleGroups.map(({ status, title, Icon, headerClasses, countClasses }) => {
        const groupItems = items.filter((it) => it.status === status);
        return (
          <section key={status} className="space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className={`flex items-center gap-2 text-sm font-semibold ${headerClasses}`}>
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{title}</span>
              </h3>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${countClasses}`}>
                {groupItems.length}
              </span>
            </div>

            {groupItems.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted">
                No {title.toLowerCase()} items in this request.
              </p>
            ) : (
              <div className="space-y-3">
                {groupItems.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    isActive={item.id === activeItemId}
                    onShowInRequest={onShowInRequest}
                    cardRef={(el) => {
                      if (itemRefs?.current) {
                        itemRefs.current[item.id] = el;
                      }
                    }}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
