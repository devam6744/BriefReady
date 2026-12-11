import { useEffect, useRef, useState } from "react";
import { analyzeRequest, fetchHealth } from "./api";
import BriefPanel from "./components/BriefPanel";
import ChecklistPanel from "./components/ChecklistPanel";
import Footer from "./components/Footer";
import Header from "./components/Header";
import Loading from "./components/Loading";
import Notice from "./components/Notice";
import OriginalPanel from "./components/OriginalPanel";
import QuestionsPanel from "./components/QuestionsPanel";
import RequestInput from "./components/RequestInput";
import ReviewPanel from "./components/ReviewPanel";
import SummaryBar from "./components/SummaryBar";
import Tabs from "./components/Tabs";
import Toast from "./components/Toast";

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

function getScrollBehavior() {
  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return "auto";
  }
  return "smooth";
}

export default function App() {
  const [serverStatus, setServerStatus] = useState("checking");
  const [inputText, setInputText] = useState("");
  const [status, setStatus] = useState("idle");
  const [isSlow, setIsSlow] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState(null);

  const [briefFields, setBriefFields] = useState([]);
  const [includeQuotes, setIncludeQuotes] = useState(true);
  const [checklist, setChecklist] = useState([]);
  const [questions, setQuestions] = useState([]);

  const [activeItemId, setActiveItemId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("review");
  const [toast, setToast] = useState(null);

  const isDesktop = useIsDesktop();
  const segmentRefs = useRef({});
  const itemRefs = useRef({});
  const toastTimerRef = useRef(null);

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

  function showToast(ok) {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast(
      ok
        ? { type: "success", message: "Copied" }
        : { type: "error", message: "Copy failed, select the text and copy manually" }
    );
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  }

  async function handleAnalyze() {
    const trimmedLength = inputText.trim().length;
    if (trimmedLength < 15 || inputText.length > 5000 || status === "loading") {
      return;
    }

    setStatus("loading");
    setIsSlow(false);
    setErrorMessage("");

    try {
      const data = await analyzeRequest(inputText, {
        onSlow: () => setIsSlow(true),
      });
      setResult(data);
      setBriefFields(structuredClone(data.brief.fields));
      setChecklist(structuredClone(data.checklist));
      setQuestions(structuredClone(data.questions));
      setIncludeQuotes(true);
      setActiveItemId(null);
      setStatusFilter("all");
      setActiveTab("review");
      setServerStatus("ready");
      setStatus("success");
    } catch (err) {
      if (err?.code === "network_error" || err?.code === "timeout") {
        setServerStatus("unreachable");
      }
      setErrorMessage(err?.message || "Something went wrong. Please try again.");
      setStatus("error");
    }
  }

  function handleNewRequest() {
    setResult(null);
    setBriefFields([]);
    setChecklist([]);
    setQuestions([]);
    setActiveItemId(null);
    setStatusFilter("all");
    setStatus("idle");
    setErrorMessage("");
  }

  function handleFilterChange(nextFilter) {
    setStatusFilter(nextFilter);
    setActiveTab("review");
  }

  function scrollTarget(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: getScrollBehavior(), block: "center" });
  }

  function handleSelectSegment(itemId) {
    setActiveItemId(itemId);
    const clickedItem = result?.items.find((it) => it.id === itemId);
    if (clickedItem && statusFilter !== "all" && statusFilter !== clickedItem.status) {
      setStatusFilter("all");
    }
    setActiveTab("review");
    requestAnimationFrame(() => {
      scrollTarget(itemRefs.current[itemId]);
    });
  }

  function handleShowInRequest(itemId) {
    setActiveItemId(itemId);
    if (!isDesktop) {
      setActiveTab("original");
    }
    requestAnimationFrame(() => {
      scrollTarget(segmentRefs.current[itemId]);
    });
  }

  function handleBriefFieldChange(fieldId, value) {
    setBriefFields((prev) =>
      prev.map((field) => (field.id === fieldId ? { ...field, value } : field))
    );
  }

  function handleResetBrief() {
    if (!result) return;
    setBriefFields(structuredClone(result.brief.fields));
  }

  function handleToggleChecklist(entryId) {
    setChecklist((prev) =>
      prev.map((entry) =>
        entry.id === entryId ? { ...entry, checked: !entry.checked } : entry
      )
    );
  }

  function handleChangeChecklistText(entryId, text) {
    setChecklist((prev) =>
      prev.map((entry) => (entry.id === entryId ? { ...entry, text } : entry))
    );
  }

  function handleDeleteChecklist(entryId) {
    setChecklist((prev) => prev.filter((entry) => entry.id !== entryId));
  }

  function handleAddChecklist(group) {
    const newId = `c-custom-${Date.now()}`;
    setChecklist((prev) => [
      ...prev,
      { id: newId, group, text: "New item", checked: false, item_id: null },
    ]);
  }

  function handleChangeQuestion(questionId, text) {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, text } : q))
    );
  }

  function handleDeleteQuestion(questionId) {
    setQuestions((prev) => prev.filter((q) => q.id !== questionId));
  }

  function handleAddQuestion() {
    const newId = `q-custom-${Date.now()}`;
    setQuestions((prev) => [
      ...prev,
      { id: newId, text: "New question for the client?", priority: "P2", item_id: "custom" },
    ]);
  }

  const tabs = isDesktop ? DESKTOP_TABS : MOBILE_TABS;
  const currentTab = !isDesktop || activeTab !== "original" ? activeTab : "review";

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Header serverStatus={serverStatus} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {status === "loading" && <Loading isSlow={isSlow} />}

        {(status === "idle" || status === "error") && (
          <RequestInput
            inputText={inputText}
            onChangeText={setInputText}
            onAnalyze={handleAnalyze}
            isError={status === "error"}
            errorMessage={errorMessage}
            isLoading={status === "loading"}
          />
        )}

        {status === "success" && result && (
          <section className="space-y-4">
            <Notice message={result.notice} />
            <SummaryBar
              items={result.items}
              mode={result.mode}
              statusFilter={statusFilter}
              onFilterChange={handleFilterChange}
              onNewRequest={handleNewRequest}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {isDesktop && (
                <div className="lg:sticky lg:top-20 lg:col-span-5">
                  <OriginalPanel
                    originalText={result.original_text}
                    items={result.items}
                    activeItemId={activeItemId}
                    onSelectSegment={handleSelectSegment}
                    segmentRefs={segmentRefs}
                  />
                </div>
              )}

              <div className="rounded-xl border border-border bg-surface lg:col-span-7">
                <Tabs tabs={tabs} activeTab={currentTab} onChange={setActiveTab} />
                <div
                  id={`panel-${currentTab}`}
                  role="tabpanel"
                  aria-labelledby={`tab-${currentTab}`}
                  className="p-4 sm:p-5"
                >
                  {currentTab === "original" && !isDesktop && (
                    <OriginalPanel
                      originalText={result.original_text}
                      items={result.items}
                      activeItemId={activeItemId}
                      onSelectSegment={handleSelectSegment}
                      segmentRefs={segmentRefs}
                    />
                  )}
                  {currentTab === "review" && (
                    <ReviewPanel
                      items={result.items}
                      statusFilter={statusFilter}
                      onClearFilter={() => setStatusFilter("all")}
                      activeItemId={activeItemId}
                      onShowInRequest={handleShowInRequest}
                      itemRefs={itemRefs}
                    />
                  )}
                  {currentTab === "brief" && (
                    <BriefPanel
                      fields={briefFields}
                      includeQuotes={includeQuotes}
                      onToggleQuotes={setIncludeQuotes}
                      onChangeField={handleBriefFieldChange}
                      onReset={handleResetBrief}
                      onCopyResult={showToast}
                    />
                  )}
                  {currentTab === "checklist" && (
                    <ChecklistPanel
                      entries={checklist}
                      onToggle={handleToggleChecklist}
                      onChangeText={handleChangeChecklistText}
                      onDelete={handleDeleteChecklist}
                      onAdd={handleAddChecklist}
                      onCopyResult={showToast}
                    />
                  )}
                  {currentTab === "questions" && (
                    <QuestionsPanel
                      questions={questions}
                      onChangeText={handleChangeQuestion}
                      onDelete={handleDeleteQuestion}
                      onAdd={handleAddQuestion}
                      onCopyResult={showToast}
                    />
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
      <Toast toast={toast} />
    </div>
  );
}
