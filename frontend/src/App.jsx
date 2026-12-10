import { useEffect, useState } from "react";
import { AlertCircle, ShieldAlert } from "lucide-react";
import { analyzeRequest, fetchHealth } from "./api";
import Footer from "./components/Footer";
import Header from "./components/Header";
import Loading from "./components/Loading";
import Notice from "./components/Notice";
import SummaryBar from "./components/SummaryBar";
import Tabs from "./components/Tabs";
import { SAMPLES } from "./samples";

const DESKTOP_TABS = [
  { id: "review", label: "Review" },
  { id: "brief", label: "Brief" },
  { id: "checklist", label: "Checklist" },
  { id: "questions", label: "Questions" },
];

const MOBILE_TABS = [{ id: "original", label: "Original" }, ...DESKTOP_TABS];

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return isDesktop;
}

export default function App() {
  const [serverStatus, setServerStatus] = useState("checking");
  const [inputText, setInputText] = useState("");
  const [status, setStatus] = useState("idle");
  const [isSlow, setIsSlow] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState("review");
  const isDesktop = useIsDesktop();

  useEffect(() => {
    const controller = new AbortController();
    let settled = false;

    const wakingTimer = setTimeout(() => {
      if (!settled) setServerStatus("waking");
    }, 3000);

    fetchHealth(controller.signal)
      .then((data) => {
        settled = true;
        clearTimeout(wakingTimer);
        setServerStatus(data?.status === "ok" ? "ready" : "unreachable");
      })
      .catch((err) => {
        settled = true;
        clearTimeout(wakingTimer);
        if (err?.name !== "AbortError") setServerStatus("unreachable");
      });

    return () => {
      settled = true;
      clearTimeout(wakingTimer);
      controller.abort();
    };
  }, []);

  const trimmedLength = inputText.trim().length;
  const isOverLimit = inputText.length > 5000;
  const canAnalyze = trimmedLength >= 15 && !isOverLimit && status !== "loading";

  async function handleAnalyze() {
    if (!canAnalyze) return;
    setStatus("loading");
    setIsSlow(false);
    setErrorMessage("");

    try {
      const data = await analyzeRequest(inputText, {
        onSlow: () => setIsSlow(true),
      });
      setResult(data);
      setActiveTab("review");
      setStatus("success");
    } catch (err) {
      setErrorMessage(err?.message || "Something went wrong. Please try again.");
      setStatus("error");
    }
  }

  function handleNewRequest() {
    setResult(null);
    setStatus("idle");
    setErrorMessage("");
  }

  const tabs = isDesktop ? DESKTOP_TABS : MOBILE_TABS;
  const currentTab = !isDesktop || activeTab !== "original" ? activeTab : "review";

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Header serverStatus={serverStatus} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {status === "loading" && <Loading isSlow={isSlow} />}

        {(status === "idle" || status === "error") && (
          <section className="mx-auto max-w-3xl space-y-5">
            {status === "error" && (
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
                  onClick={handleAnalyze}
                  className="min-h-[44px] shrink-0 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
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
                We separate confirmed requirements, vague wording, and missing decisions—always
                quoting the client&apos;s exact words.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted">Try a sample:</span>
                {SAMPLES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => setInputText(sample.text)}
                    className="min-h-[44px] rounded-full border border-border bg-surface-subtle px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-primary/40 hover:bg-primary-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
                  onChange={(e) => setInputText(e.target.value)}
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
                    Don&apos;t paste passwords, payment details or other sensitive information. Your
                    text is sent to an AI service (Google Gemini) to be analysed. Our server does
                    not store it.
                  </span>
                </p>
                <button
                  type="button"
                  disabled={!canAnalyze}
                  onClick={handleAnalyze}
                  className="min-h-[44px] shrink-0 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  Analyze Request
                </button>
              </div>
            </div>
          </section>
        )}

        {status === "success" && result && (
          <section className="space-y-4">
            <Notice message={result.notice} />
            <SummaryBar
              items={result.items}
              mode={result.mode}
              onNewRequest={handleNewRequest}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {isDesktop && (
                <div className="rounded-xl border border-border bg-surface p-5 lg:col-span-5">
                  <h2 className="text-base font-semibold text-ink">Original request</h2>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                    {result.original_text}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-border bg-surface lg:col-span-7">
                <Tabs tabs={tabs} activeTab={currentTab} onChange={setActiveTab} />
                <div
                  id={`panel-${currentTab}`}
                  role="tabpanel"
                  aria-labelledby={`tab-${currentTab}`}
                  className="p-5"
                >
                  {currentTab === "original" && !isDesktop && (
                    <div>
                      <h2 className="text-base font-semibold text-ink">Original request</h2>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                        {result.original_text}
                      </p>
                    </div>
                  )}
                  {currentTab === "review" && (
                    <div className="space-y-2.5">
                      <h2 className="text-base font-semibold text-ink">
                        Review ({result.items.length} items)
                      </h2>
                      {result.items.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-lg border border-border bg-surface-subtle p-3.5 text-sm"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-medium text-ink">{item.label}</span>
                            <span className="text-xs uppercase text-muted">{item.status}</span>
                          </div>
                          <p className="mt-1 text-ink">{item.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {currentTab === "brief" && (
                    <div className="space-y-2.5">
                      <h2 className="text-base font-semibold text-ink">
                        Draft brief. Edit before sharing.
                      </h2>
                      {result.brief.fields.map((field) => (
                        <div key={field.id} className="rounded-lg border border-border p-3 text-sm">
                          <span className="font-medium text-ink">{field.label}: </span>
                          <span className="text-muted">{field.value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {currentTab === "checklist" && (
                    <div className="space-y-2">
                      <h2 className="text-base font-semibold text-ink">Checklist</h2>
                      {result.checklist.map((entry) => (
                        <div key={entry.id} className="rounded-lg border border-border p-3 text-sm">
                          {entry.text}
                        </div>
                      ))}
                    </div>
                  )}
                  {currentTab === "questions" && (
                    <div className="space-y-2">
                      <h2 className="text-base font-semibold text-ink">Questions</h2>
                      {result.questions.map((q, idx) => (
                        <div key={q.id} className="rounded-lg border border-border p-3 text-sm">
                          {idx + 1}. {q.text}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
