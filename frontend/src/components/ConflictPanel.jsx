import { useState } from "react";
import { AlertOctagon, CheckCircle2 } from "lucide-react";

function SourceTag({ source }) {
  const isReply = source === "reply";
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
        isReply
          ? "border-primary/30 bg-primary-soft text-primary"
          : "border-border bg-surface-subtle text-muted"
      }`}
    >
      {isReply ? "Client reply" : "Original request"}
    </span>
  );
}

export default function ConflictPanel({ conflicts = [], onResolve }) {
  const [customInputs, setCustomInputs] = useState({});

  if (conflicts.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-surface-subtle p-6 text-center">
        <CheckCircle2 className="mx-auto h-6 w-6 text-confirmed-fg" aria-hidden="true" />
        <h2 className="mt-2 text-base font-semibold text-ink">No conflicts detected</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          When a request or follow-up reply states two different dates, budgets, page counts, or
          content owners, both quotes appear side-by-side here so you can choose without guessing.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-ink">Conflict review. Never auto-picked.</h2>
        <p className="mt-1 text-xs text-muted">
          Brief fields stay &ldquo;To be confirmed&rdquo; until you choose which client statement holds.
        </p>
      </div>

      {conflicts.map((conflict) => {
        const isResolved = Boolean(conflict.resolved_choice);
        const customVal = customInputs[conflict.id] ?? conflict.custom_value ?? "";

        return (
          <section
            key={conflict.id}
            className={`rounded-xl border p-4 sm:p-5 ${
              isResolved
                ? "border-green-200 bg-green-50/30"
                : "border-orange-300 bg-conflict-bg/35"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isResolved ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-confirmed-fg" aria-hidden="true" />
                ) : (
                  <AlertOctagon className="h-4 w-4 shrink-0 text-conflict-fg" aria-hidden="true" />
                )}
                <h3 className="text-sm font-semibold text-ink">{conflict.label}</h3>
              </div>

              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
                  isResolved
                    ? "border-green-200 bg-confirmed-bg text-confirmed-fg"
                    : "border-orange-300 bg-conflict-bg text-conflict-fg"
                }`}
              >
                {isResolved ? "Resolved" : "Unresolved — choose one"}
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { key: "a", title: "Option A", opt: conflict.option_a },
                { key: "b", title: "Option B", opt: conflict.option_b },
              ].map(({ key, title, opt }) => {
                const isSelected = conflict.resolved_choice === key;
                return (
                  <div
                    key={key}
                    className={`flex flex-col justify-between rounded-lg border bg-surface p-3.5 ${
                      isSelected ? "border-confirmed-fg ring-2 ring-confirmed-fg/30" : "border-border"
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">{title}</span>
                        <SourceTag source={opt?.source} />
                      </div>
                      <p className="mt-2 text-sm font-semibold text-ink">{opt?.text}</p>
                      {opt?.quote && (
                        <p className="mt-1.5 rounded bg-surface-subtle px-2.5 py-1.5 text-xs text-muted">
                          Client said: &ldquo;{opt.quote}&rdquo;
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onResolve(conflict.id, key)}
                      className={`mt-3 min-h-[44px] w-full rounded-lg border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isSelected
                          ? "border-confirmed-fg bg-confirmed-fg text-white"
                          : "border-border bg-surface text-ink hover:border-primary hover:bg-primary-soft/50"
                      }`}
                    >
                      {isSelected ? `Selected (${title})` : `Use ${title}`}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-3.5 flex flex-col gap-2 border-t border-border/80 pt-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor={`custom-conflict-${conflict.id}`}
                  className="block text-xs font-medium text-muted"
                >
                  Or enter settled value manually
                </label>
                <input
                  id={`custom-conflict-${conflict.id}`}
                  type="text"
                  value={customVal}
                  onChange={(e) =>
                    setCustomInputs((prev) => ({ ...prev, [conflict.id]: e.target.value }))
                  }
                  placeholder={`Confirmed ${conflict.label.toLowerCase()}...`}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <button
                type="button"
                disabled={!customVal.trim()}
                onClick={() => onResolve(conflict.id, "custom", customVal)}
                className="min-h-[44px] shrink-0 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Apply custom
              </button>
            </div>
          </section>
        );
      })}
    </div>
  );
}
