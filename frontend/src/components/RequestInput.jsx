import { AlertCircle, ShieldAlert } from "lucide-react";
import { SAMPLES } from "../samples";

export default function RequestInput({
  inputText,
  onChangeText,
  onAnalyze,
  isError,
  errorMessage,
  isLoading,
}) {
  const trimmedLength = inputText.trim().length;
  const isOverLimit = inputText.length > 5000;
  const canAnalyze = trimmedLength >= 15 && !isOverLimit && !isLoading;

  function handleKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && canAnalyze) {
      e.preventDefault();
      onAnalyze();
    }
  }

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      {isError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-missing-bg p-4 text-missing-fg sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="text-sm font-medium">{errorMessage}</p>
          </div>
          <button
            type="button"
            disabled={!canAnalyze}
            onClick={onAnalyze}
            className="min-h-[44px] shrink-0 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-surface p-5 sm:p-7">
        <h2 className="text-2xl font-semibold tracking-tight text-ink">
          Paste your client&apos;s project request
        </h2>
        <p className="mt-1.5 text-sm text-muted">
          We separate confirmed requirements, vague wording, and missing decisions—always quoting
          the client&apos;s exact words.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted">Try a sample:</span>
          {SAMPLES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onChangeText(sample.text)}
              className="min-h-[44px] rounded-full border border-border bg-surface-subtle px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-primary/40 hover:bg-primary-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {sample.label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          <label htmlFor="request-input" className="sr-only">
            Client project request
          </label>
          <textarea
            id="request-input"
            rows={8}
            value={inputText}
            onChange={(e) => onChangeText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Paste an email, WhatsApp message, or chat request here..."
            className="w-full rounded-lg border border-border bg-surface px-4 py-3 text-base leading-relaxed text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="text-muted">Minimum 15 characters</span>
            <span className={isOverLimit ? "font-semibold text-missing-fg" : "text-muted"}>
              {inputText.length} / 5000
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              Don&apos;t paste passwords, payment details or other sensitive information. Your text
              is sent to an AI service (Google Gemini) to be analysed. Drafts are saved only in this
              browser; our server does not store them.
            </span>
          </p>
          <button
            type="button"
            disabled={!canAnalyze}
            onClick={onAnalyze}
            className="min-h-[44px] shrink-0 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Analyze Request
          </button>
        </div>
      </div>
    </section>
  );
}
