import { Plus, Trash2 } from "lucide-react";
import { formatChecklist } from "../lib/format";
import CopyButton from "./CopyButton";

const GROUPS = [
  { id: "deliverables", title: "Deliverables", accent: "text-confirmed-fg" },
  { id: "agreed", title: "Agreed", accent: "text-primary" },
  { id: "decisions", title: "Decisions needed", accent: "text-unclear-fg" },
];

export default function ChecklistPanel({
  entries,
  onToggle,
  onChangeText,
  onDelete,
  onAdd,
  onCopyResult,
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="text-base font-semibold text-ink">Deliverables &amp; Decisions Checklist</h2>
          <p className="mt-0.5 text-xs text-muted">
            Check off, edit, add, or remove items before copying.
          </p>
        </div>
        <CopyButton
          label="Copy checklist"
          variant="primary"
          getText={() => formatChecklist(entries)}
          onCopyResult={onCopyResult}
        />
      </div>

      {GROUPS.map((group) => {
        const groupEntries = entries.filter((e) => e.group === group.id);
        return (
          <section key={group.id} className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className={`text-sm font-semibold ${group.accent}`}>
                {group.title} ({groupEntries.length})
              </h3>
              <button
                type="button"
                onClick={() => onAdd(group.id)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-primary transition hover:bg-primary-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Add item</span>
              </button>
            </div>

            {groupEntries.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted">
                No entries in {group.title.toLowerCase()}.
              </p>
            ) : (
              <ul className="space-y-2">
                {groupEntries.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-1.5"
                  >
                    <label className="flex min-h-[44px] cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={entry.checked}
                        onChange={() => onToggle(entry.id)}
                        aria-label={`Mark ${entry.text} complete`}
                        className="h-4 w-4 rounded border-border accent-primary"
                      />
                    </label>
                    <input
                      type="text"
                      value={entry.text}
                      aria-label={`Checklist item in ${group.title}`}
                      onChange={(e) => onChangeText(entry.id, e.target.value)}
                      className={`min-h-[44px] flex-1 rounded-md border border-transparent bg-transparent px-2 text-sm focus:border-primary focus:bg-surface focus:outline-none ${
                        entry.checked ? "text-muted line-through" : "text-ink"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => onDelete(entry.id)}
                      aria-label={`Delete checklist item ${entry.text}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted transition hover:bg-missing-bg hover:text-missing-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
