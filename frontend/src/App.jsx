import { useEffect, useRef, useState } from "react";
import { analyzeReply, analyzeRequest, fetchHealth } from "./api";
import BriefPanel from "./components/BriefPanel";
import ChecklistPanel from "./components/ChecklistPanel";
import ConflictPanel from "./components/ConflictPanel";
import Footer from "./components/Footer";
import Header from "./components/Header";
import Loading from "./components/Loading";
import Notice from "./components/Notice";
import OriginalPanel from "./components/OriginalPanel";
import QuestionsPanel from "./components/QuestionsPanel";
import ReplyPanel from "./components/ReplyPanel";
import RequestInput from "./components/RequestInput";
import ReviewPanel from "./components/ReviewPanel";
import SavedDraftsPanel from "./components/SavedDraftsPanel";
import SummaryBar from "./components/SummaryBar";
import Tabs from "./components/Tabs";
import Toast from "./components/Toast";
import {
  applyReplyProposal,
  dismissUnusedLine,
  promoteUnusedLine,
  resolveConflict,
} from "./lib/reconcile";
import {
  clearAllProjects,
  deleteProject,
  loadActiveProjectId,
  loadProjects,
  saveProjectSnapshot,
  setActiveProjectId as persistActiveProjectId,
} from "./lib/storage";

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

function getInitialSnapshot() {
  const projects = loadProjects();
  const activeId = loadActiveProjectId();
  const draft = activeId ? projects.find((p) => p.id === activeId && p.result) : null;
  return { projects, draft };
}

export default function App() {
  const [initialSnap] = useState(getInitialSnapshot);
  const initialDraft = initialSnap.draft;

  const [serverStatus, setServerStatus] = useState("checking");
  const [savedProjects, setSavedProjects] = useState(initialSnap.projects);
  const [activeProjectId, setActiveProjectId] = useState(initialDraft?.id || null);
  const [draftsOpen, setDraftsOpen] = useState(false);

  const [inputText, setInputText] = useState(initialDraft?.inputText || "");
  const [status, setStatus] = useState(initialDraft ? "success" : "idle");
  const [isSlow, setIsSlow] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState(initialDraft?.result || null);

  const [items, setItems] = useState(initialDraft?.items || []);
  const [briefFields, setBriefFields] = useState(initialDraft?.briefFields || []);
  const [checklist, setChecklist] = useState(initialDraft?.checklist || []);
  const [questions, setQuestions] = useState(initialDraft?.questions || []);
  const [conflicts, setConflicts] = useState(initialDraft?.conflicts || []);
  const [unusedLines, setUnusedLines] = useState(initialDraft?.unusedLines || []);
  const [includeQuotes, setIncludeQuotes] = useState(initialDraft?.includeQuotes ?? true);

  const [showUnused, setShowUnused] = useState(false);
  const [activeUnusedId, setActiveUnusedId] = useState(null);
  const [activeItemId, setActiveItemId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("review");
  const [toast, setToast] = useState(null);

  const [replyText, setReplyText] = useState(initialDraft?.replyText || "");
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyIsSlow, setReplyIsSlow] = useState(false);
  const [replyError, setReplyError] = useState("");
  const [replyResult, setReplyResult] = useState(initialDraft?.replyResult || null);
  const [replyDecisions, setReplyDecisions] = useState(initialDraft?.replyDecisions || {});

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

  useEffect(() => {
    if (status !== "success" || !activeProjectId || !result) {
      return;
    }
    const { projects } = saveProjectSnapshot({
      id: activeProjectId,
      inputText,
      result,
      items,
      briefFields,
      checklist,
      questions,
      conflicts,
      unusedLines,
      includeQuotes,
      replyText,
      replyResult,
      replyDecisions,
    });
    setSavedProjects(projects);
  }, [
    status,
    activeProjectId,
    inputText,
    result,
    items,
    briefFields,
    checklist,
    questions,
    conflicts,
    unusedLines,
    includeQuotes,
    replyText,
    replyResult,
    replyDecisions,
  ]);

  function showToast(ok, customMessage) {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    if (customMessage) {
      setToast({ type: ok ? "success" : "error", message: customMessage });
    } else {
      setToast(
        ok
          ? { type: "success", message: "Copied" }
          : { type: "error", message: "Copy failed, select the text and copy manually" }
      );
    }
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
      const newProjectId = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setActiveProjectId(newProjectId);
      setResult(data);
      setItems(structuredClone(data.items || []));
      setBriefFields(structuredClone(data.brief?.fields || []));
      setChecklist(structuredClone(data.checklist || []));
      setQuestions(structuredClone(data.questions || []));
      setConflicts(structuredClone(data.conflicts || []));
      setUnusedLines(structuredClone(data.unused_lines || []));
      setShowUnused(false);
      setActiveUnusedId(null);
      setIncludeQuotes(true);
      setActiveItemId(null);
      setStatusFilter("all");
      setActiveTab("review");
      setDraftsOpen(false);
      setReplyText("");
      setReplyResult(null);
      setReplyDecisions({});
      setReplyError("");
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
    persistActiveProjectId(null);
    setActiveProjectId(null);
    setResult(null);
    setItems([]);
    setBriefFields([]);
    setChecklist([]);
    setQuestions([]);
    setConflicts([]);
    setUnusedLines([]);
    setShowUnused(false);
    setActiveUnusedId(null);
    setActiveItemId(null);
    setStatusFilter("all");
    setDraftsOpen(false);
    setReplyText("");
    setReplyResult(null);
    setReplyDecisions({});
    setReplyError("");
    setStatus("idle");
    setErrorMessage("");
  }

  function handleOpenSavedProject(projectId) {
    const proj = savedProjects.find((p) => p.id === projectId);
    if (!proj || !proj.result) return;
    persistActiveProjectId(proj.id);
    setActiveProjectId(proj.id);
    setInputText(proj.inputText || "");
    setResult(proj.result);
    setItems(structuredClone(proj.items || []));
    setBriefFields(structuredClone(proj.briefFields || []));
    setChecklist(structuredClone(proj.checklist || []));
    setQuestions(structuredClone(proj.questions || []));
    setConflicts(structuredClone(proj.conflicts || []));
    setUnusedLines(structuredClone(proj.unusedLines || []));
    setIncludeQuotes(proj.includeQuotes ?? true);
    setReplyText(proj.replyText || "");
    setReplyResult(proj.replyResult || null);
    setReplyDecisions(proj.replyDecisions || {});
    setReplyError("");
    setShowUnused(false);
    setActiveUnusedId(null);
    setActiveItemId(null);
    setStatusFilter("all");
    setActiveTab("review");
    setDraftsOpen(false);
    setStatus("success");
    showToast(true, "Loaded saved draft");
  }

  function handleDeleteSavedProject(projectId) {
    const next = deleteProject(projectId);
    setSavedProjects(next);
    if (projectId === activeProjectId) {
      handleNewRequest();
    }
    showToast(true, "Draft deleted");
  }

  function handleClearAllSavedProjects() {
    clearAllProjects();
    setSavedProjects([]);
    if (status === "success") {
      handleNewRequest();
    }
    showToast(true, "Cleared saved drafts");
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
    setActiveUnusedId(null);
    const clickedItem = items.find((it) => it.id === itemId);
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
    setActiveUnusedId(null);
    if (!isDesktop) {
      setActiveTab("original");
    }
    requestAnimationFrame(() => {
      scrollTarget(segmentRefs.current[itemId]);
    });
  }

  function handleOpenUnused() {
    setShowUnused(true);
    if (!isDesktop) {
      setActiveTab("original");
    }
    if (!activeUnusedId && unusedLines.length > 0) {
      setActiveUnusedId(unusedLines[0].id);
    }
  }

  function handleSelectUnused(unusedId) {
    setActiveUnusedId(unusedId);
    setActiveItemId(null);
  }

  function handlePromoteUnused(unusedLine, asStatus) {
    const next = promoteUnusedLine(
      { items, briefFields, checklist, questions, unusedLines },
      unusedLine,
      asStatus
    );
    setItems(next.items);
    setUnusedLines(next.unusedLines);
    setChecklist(next.checklist);
    setActiveUnusedId(next.unusedLines[0]?.id || null);
    showToast(true, asStatus === "confirmed" ? "Added as Note" : "Flagged Unclear");
  }

  function handleDismissUnused(unusedId) {
    const next = dismissUnusedLine({ unusedLines }, unusedId);
    setUnusedLines(next.unusedLines);
    setActiveUnusedId(next.unusedLines[0]?.id || null);
  }

  async function handleAnalyzeReply() {
    if (!result || replyText.trim().length < 5 || replyText.length > 5000 || replyLoading) {
      return;
    }
    setReplyLoading(true);
    setReplyIsSlow(false);
    setReplyError("");

    try {
      const data = await analyzeReply(
        {
          originalText: result.original_text,
          currentItems: items,
          replyText,
        },
        { onSlow: () => setReplyIsSlow(true) }
      );
      setReplyResult(data);
      setReplyDecisions({});
      if (data.conflicts && data.conflicts.length > 0) {
        setConflicts((prev) => {
          const existingIds = new Set(prev.map((c) => c.id));
          const merged = [...prev];
          for (const cf of data.conflicts) {
            if (!existingIds.has(cf.id)) {
              merged.push(cf);
            }
          }
          return merged;
        });
      }
      setServerStatus("ready");
    } catch (err) {
      if (err?.code === "network_error" || err?.code === "timeout") {
        setServerStatus("unreachable");
      }
      setReplyError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setReplyLoading(false);
    }
  }

  function handleAcceptProposal(proposal) {
    const next = applyReplyProposal(
      { items, briefFields, checklist, questions, conflicts },
      proposal
    );
    setItems(next.items);
    setBriefFields(next.briefFields);
    setChecklist(next.checklist);
    setQuestions(next.questions);
    setReplyDecisions((prev) => ({ ...prev, [proposal.id]: "accepted" }));
    showToast(true, "Applied update");
  }

  function handleRejectProposal(proposalId) {
    setReplyDecisions((prev) => ({ ...prev, [proposalId]: "rejected" }));
  }

  function handleAcceptAllNonConflicting() {
    if (!replyResult?.proposals) return;
    let state = { items, briefFields, checklist, questions, conflicts };
    const nextDecisions = { ...replyDecisions };
    for (const prop of replyResult.proposals) {
      if (prop.action !== "conflict" && !nextDecisions[prop.id]) {
        state = applyReplyProposal(state, prop);
        nextDecisions[prop.id] = "accepted";
      }
    }
    setItems(state.items);
    setBriefFields(state.briefFields);
    setChecklist(state.checklist);
    setQuestions(state.questions);
    setReplyDecisions(nextDecisions);
    showToast(true, "Applied non-conflicting updates");
  }

  function handleResolveConflict(conflictId, choice, customValue = "") {
    const next = resolveConflict(
      { items, briefFields, checklist, questions, conflicts },
      conflictId,
      choice,
      customValue
    );
    setItems(next.items);
    setConflicts(next.conflicts);
    setBriefFields(next.briefFields);
    setChecklist(next.checklist);
    setQuestions(next.questions);
    showToast(true, "Conflict resolved");
  }

  function handleBriefFieldChange(fieldId, value) {
    setBriefFields((prev) =>
      prev.map((field) =>
        field.id === fieldId ? { ...field, value, manuallyEdited: true } : field
      )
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

  const unresolvedConflictsCount = conflicts.filter((c) => !c.resolved_choice).length;
  const desktopTabs = [
    { id: "review", label: "Review" },
    { id: "brief", label: "Brief" },
    { id: "checklist", label: "Checklist" },
    { id: "questions", label: "Questions" },
    { id: "reply", label: "Reply Update" },
    { id: "conflicts", label: "Conflicts", badge: unresolvedConflictsCount },
  ];
  const mobileTabs = [{ id: "original", label: "Original" }, ...desktopTabs];

  const tabs = isDesktop ? desktopTabs : mobileTabs;
  const currentTab = !isDesktop || activeTab !== "original" ? activeTab : "review";

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Header serverStatus={serverStatus} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {status === "loading" && <Loading isSlow={isSlow} />}

        {(status === "idle" || status === "error") && (
          <div className="space-y-6">
            <RequestInput
              inputText={inputText}
              onChangeText={setInputText}
              onAnalyze={handleAnalyze}
              isError={status === "error"}
              errorMessage={errorMessage}
              isLoading={status === "loading"}
            />
            <SavedDraftsPanel
              projects={savedProjects}
              activeProjectId={activeProjectId}
              onSelectProject={handleOpenSavedProject}
              onDeleteProject={handleDeleteSavedProject}
              onClearAll={handleClearAllSavedProjects}
            />
          </div>
        )}

        {status === "success" && result && (
          <section className="space-y-4">
            <Notice message={result.notice} />
            <SummaryBar
              items={items}
              mode={result.mode}
              statusFilter={statusFilter}
              unresolvedConflictsCount={unresolvedConflictsCount}
              unusedCount={unusedLines.length}
              savedCount={savedProjects.length}
              draftsOpen={draftsOpen}
              onToggleDrafts={() => setDraftsOpen((prev) => !prev)}
              onFilterChange={handleFilterChange}
              onOpenConflicts={() => setActiveTab("conflicts")}
              onOpenUnused={handleOpenUnused}
              onNewRequest={handleNewRequest}
            />

            {draftsOpen && (
              <SavedDraftsPanel
                compact
                projects={savedProjects}
                activeProjectId={activeProjectId}
                onSelectProject={handleOpenSavedProject}
                onDeleteProject={handleDeleteSavedProject}
                onClearAll={handleClearAllSavedProjects}
              />
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {isDesktop && (
                <div className="lg:sticky lg:top-20 lg:col-span-5">
                  <OriginalPanel
                    originalText={result.original_text}
                    items={items}
                    unusedLines={unusedLines}
                    showUnused={showUnused}
                    onToggleUnused={() => setShowUnused((prev) => !prev)}
                    activeItemId={activeItemId}
                    activeUnusedId={activeUnusedId}
                    onSelectSegment={handleSelectSegment}
                    onSelectUnused={handleSelectUnused}
                    onPromoteUnused={handlePromoteUnused}
                    onDismissUnused={handleDismissUnused}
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
                      items={items}
                      unusedLines={unusedLines}
                      showUnused={showUnused}
                      onToggleUnused={() => setShowUnused((prev) => !prev)}
                      activeItemId={activeItemId}
                      activeUnusedId={activeUnusedId}
                      onSelectSegment={handleSelectSegment}
                      onSelectUnused={handleSelectUnused}
                      onPromoteUnused={handlePromoteUnused}
                      onDismissUnused={handleDismissUnused}
                      segmentRefs={segmentRefs}
                    />
                  )}
                  {currentTab === "review" && (
                    <ReviewPanel
                      items={items}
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
                  {currentTab === "reply" && (
                    <ReplyPanel
                      replyText={replyText}
                      onChangeReplyText={setReplyText}
                      onAnalyzeReply={handleAnalyzeReply}
                      isLoading={replyLoading}
                      isSlow={replyIsSlow}
                      errorMessage={replyError}
                      replyResult={replyResult}
                      decisions={replyDecisions}
                      onAcceptProposal={handleAcceptProposal}
                      onRejectProposal={handleRejectProposal}
                      onAcceptAllNonConflicting={handleAcceptAllNonConflicting}
                      onOpenConflicts={() => setActiveTab("conflicts")}
                    />
                  )}
                  {currentTab === "conflicts" && (
                    <ConflictPanel
                      conflicts={conflicts}
                      onResolve={handleResolveConflict}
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
