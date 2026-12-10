import { Plus, Trash2 } from "lucide-react";
import { formatClientMessage, formatQuestions } from "../lib/format";
import CopyButton from "./CopyButton";

const PRIORITY_STYLES = {
  P1: "bg-missing-bg text-missing-fg border-red-200",
  P2: "bg-unclear-bg text-unclear-fg border-amber-200",
  P3: "bg-slate-100 text-muted border-slate-200",
};

export default function QuestionsPanel({
  questions,
  onChangeText,
  onDelete,
  onAdd,
  onCopyResult,
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Questions for your client ({questions.length})
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Prioritised to settle scope, deadline, and budget first. Edit before sending.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CopyButton
            label="Copy questions"
            variant="secondary"
            getText={() => formatQuestions(questions)}
            onCopyResult={onCopyResult}
          />
          <CopyButton
            label="Copy message to client"
            variant="primary"
            getText={() => formatClientMessage(questions)}
            onCopyResult={onCopyResult}
          />
        </div>
      </div>

      {questions.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted">
          No open questions left. You can still copy the ready-to-proceed message above or add a
          question below.
        </p>
      ) : (
        <ol className="space-y-3">
          {questions.map((q, idx) => {
            const pStyle = PRIORITY_STYLES[q.priority] || PRIORITY_STYLES.P2;
            const rows = Math.max(2, Math.min(5, Math.ceil(q.text.length / 64)));
            return (
              <li
                key={q.id}
                className="rounded-lg border border-border bg-surface-subtle p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
                      {idx + 1}
                    </span>
                    <span className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${pStyle}`}>
                      {q.priority || "P2"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDelete(q.id)}
                    aria-label={`Delete question ${idx + 1}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted transition hover:bg-missing-bg hover:text-missing-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <textarea
                  rows={rows}
                  value={q.text}
                  aria-label={`Question ${idx + 1}`}
                  onChange={(e) => onChangeText(q.id, e.target.value)}
                  className="mt-2 w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-sm leading-relaxed text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </li>
            );
          })}
        </ol>
      )}

      <div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-primary transition hover:bg-primary-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Add question</span>
        </button>
      </div>
    </div>
  );
}
