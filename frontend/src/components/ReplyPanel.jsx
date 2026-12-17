import { AlertCircle, AlertOctagon, Check, Loader2, Sparkles, X } from "lucide-react";
import Notice from "./Notice";

const SAMPLE_REPLY =
  "By 25 January. We need 5 pages: Home, Menu, Gallery, About and Contact pages. Budget is ₹45,000 and I'll provide the menu text and photos.";

const ACTION_BADGE = {
  resolve: { label: "Settles item", classes: "bg-confirmed-bg text-confirmed-fg border-green-200" },
  add: { label: "New detail", classes: "bg-primary-soft text-primary border-primary/25" },
  clarify: { label: "Still unclear", classes: "bg-unclear-bg text-unclear-fg border-amber-200" },
  conflict: { label: "Conflict", classes: "bg-conflict-bg text-conflict-fg border-orange-300" },
};

export default function ReplyPanel({
  replyText,
  onChangeReplyText,
  onAnalyzeReply,
  isLoading,
  isSlow,
  errorMessage,
  replyResult,
  decisions = {},
  onAcceptProposal,
  onRejectProposal,
  onAcceptAllNonConflicting,
  onOpenConflicts,
}) {
  const trimmedLen = replyText.trim().length;
  const isOverLimit = replyText.length > 5000;
  const canAnalyze = trimmedLen >= 5 && !isOverLimit && !isLoading;

  const proposals = replyResult?.proposals || [];
  const pendingSafe = proposals.filter(
    (p) => p.action !== "conflict" && !decisions[p.id]
  );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-ink">Client reply update</h2>
        <p className="mt-1 text-xs text-muted">
          Paste your client&apos;s follow-up message. BriefReady quotes exact answers, resolves
          pending items, and flags any conflicts for your review.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-missing-bg p-3.5 text-missing-fg sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="text-xs font-medium">{errorMessage}</p>
          </div>
          <button
            type="button"
            disabled={!canAnalyze}
            onClick={onAnalyzeReply}
            className="min-h-[44px] shrink-0 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-primary-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Retry
          </button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-surface-subtle p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="reply-input" className="text-sm font-medium text-ink">
            Client follow-up reply
          </label>
          <button
            type="button"
            onClick={() => onChangeReplyText(SAMPLE_REPLY)}
            className="min-h-[44px] rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ink transition hover:border-primary/40 hover:bg-primary-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Try sample reply
          </button>
        </div>

        <textarea
          id="reply-input"
          rows={4}
          value={replyText}
          onChange={(e) => onChangeReplyText(e.target.value)}
          placeholder="Paste the client's WhatsApp or email reply here..."
          className="mt-2 w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <span className={`text-xs ${isOverLimit ? "font-semibold text-missing-fg" : "text-muted"}`}>
            {replyText.length} / 5000 (minimum 5 characters)
          </span>
          <button
            type="button"
            disabled={!canAnalyze}
            aria-busy={isLoading}
            onClick={onAnalyzeReply}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                <span>Analyzing reply...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Analyze Reply</span>
              </>
            )}
          </button>
        </div>

        {isLoading && isSlow && (
          <p className="mt-2 text-xs text-unclear-fg" role="status">
            The free server may need up to a minute to wake up the first time.
          </p>
        )}
      </div>

      {replyResult && (
        <div className="space-y-4">
          <Notice message={replyResult.notice} />

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-ink">
                Proposed updates ({proposals.length})
              </h3>
              <span className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-xs text-muted">
                {replyResult.mode === "ai" ? "AI + rules" : "Rules only"}
              </span>
            </div>

            {pendingSafe.length > 0 && (
              <button
                type="button"
                onClick={onAcceptAllNonConflicting}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-confirmed-fg/40 bg-confirmed-bg px-3 py-1.5 text-xs font-semibold text-confirmed-fg transition hover:bg-green-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Accept non-conflicting ({pendingSafe.length})</span>
              </button>
            )}
          </div>

          {proposals.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted">
              No concrete or unclear requirement updates were extracted from this reply.
            </p>
          ) : (
            <div className="space-y-3">
              {proposals.map((prop) => {
                const badge = ACTION_BADGE[prop.action] || ACTION_BADGE.add;
                const decision = decisions[prop.id];
                const isConflict = prop.action === "conflict";

                return (
                  <article
                    key={prop.id}
                    className="rounded-lg border border-border bg-surface p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-sm font-semibold text-ink">{prop.item.label}</span>
                      </div>

                      {decision && (
                        <span
                          className={`text-xs font-semibold ${
                            decision === "accepted" ? "text-confirmed-fg" : "text-muted"
                          }`}
                        >
                          {decision === "accepted" ? "Applied to workspace" : "Dismissed"}
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-sm font-medium text-ink">{prop.item.text}</p>
                    {prop.item.quote && (
                      <p className="mt-1.5 rounded bg-surface-subtle px-2.5 py-1.5 text-xs text-muted">
                        Client replied: &ldquo;{prop.item.quote}&rdquo;
                      </p>
                    )}
                    {prop.item.reason && (
                      <p className="mt-1.5 text-xs text-unclear-fg">{prop.item.reason}</p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2">
                      {isConflict ? (
                        <button
                          type="button"
                          onClick={onOpenConflicts}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-orange-300 bg-conflict-bg px-3 py-1.5 text-xs font-semibold text-conflict-fg transition hover:bg-orange-200/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Review in Conflicts</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={decision === "accepted"}
                            onClick={() => onAcceptProposal(prop)}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-confirmed-fg px-3.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{decision === "accepted" ? "Accepted" : "Accept"}</span>
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(decision)}
                            onClick={() => onRejectProposal(prop.id)}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-ink transition hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Reject</span>
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {replyResult.unused_lines && replyResult.unused_lines.length > 0 && (
            <div className="rounded-lg border border-border bg-unused-bg p-3.5 text-xs">
              <p className="font-semibold text-ink">
                Unquoted lines in reply ({replyResult.unused_lines.length})
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-unused-fg">
                {replyResult.unused_lines.map((line) => (
                  <li key={line.id}>{line.text}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
