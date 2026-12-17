import { FolderOpen, HardDrive, MessageSquarePlus, Trash2 } from "lucide-react";

function formatTimestamp(iso) {
  if (!iso) return "";
  try {
    const dt = new Date(iso);
    return dt.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function SavedDraftsPanel({
  projects = [],
  activeProjectId = null,
  onSelectProject,
  onDeleteProject,
  onClearAll,
  compact = false,
}) {
  if (!projects || projects.length === 0) return null;

  return (
    <section
      aria-label="Saved client drafts in this browser"
      className={`rounded-xl border border-border bg-surface ${compact ? "p-4" : "mx-auto max-w-3xl p-5 sm:p-6"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <HardDrive className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-ink">
            Saved client drafts ({projects.length})
          </h2>
          <span className="rounded-md bg-surface-subtle px-2 py-0.5 text-xs text-muted">
            Browser localStorage only
          </span>
        </div>

        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition hover:border-red-200 hover:bg-missing-bg hover:text-missing-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Clear all</span>
        </button>
      </div>

      <ul className="mt-3 space-y-2.5">
        {projects.map((proj) => {
          const confirmedCount = (proj.items || []).filter((i) => i.status === "confirmed").length;
          const unclearCount = (proj.items || []).filter((i) => i.status === "unclear").length;
          const unresolvedConflicts = (proj.conflicts || []).filter((c) => !c.resolved_choice).length;
          const isCurrent = proj.id === activeProjectId;

          return (
            <li
              key={proj.id}
              className={`flex flex-col gap-3 rounded-lg border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                isCurrent ? "border-primary bg-primary-soft/25" : "border-border bg-surface-subtle"
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-ink">{proj.title}</p>
                  {isCurrent && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-white">
                      Active
                    </span>
                  )}
                  {proj.replyResult && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                      <MessageSquarePlus className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Has reply</span>
                    </span>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span>{confirmedCount} confirmed</span>
                  <span>·</span>
                  <span>{unclearCount} unclear</span>
                  {unresolvedConflicts > 0 && (
                    <>
                      <span>·</span>
                      <span className="font-medium text-conflict-fg">
                        {unresolvedConflicts} conflicts
                      </span>
                    </>
                  )}
                  {proj.updatedAt && (
                    <>
                      <span>·</span>
                      <span>Saved {formatTimestamp(proj.updatedAt)}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectProject(proj.id)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <FolderOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{isCurrent ? "Selected" : "Open draft"}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete draft ${proj.title}`}
                  onClick={() => onDeleteProject(proj.id)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border bg-surface text-muted transition hover:border-red-200 hover:bg-missing-bg hover:text-missing-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
