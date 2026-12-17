const DELIVERABLE_CATS = new Set(["deliverable", "pages", "features"]);

function syncCategoryBrief(field, items, conflicts, overrideValue = null) {
  const cat = field.id === "constraints" ? "constraint" : field.id;
  const fallbackValue = field.id === "constraints" ? "None stated" : "To be confirmed";
  const catItems = items.filter((it) => it.category === cat);
  const confirmed = catItems.filter((it) => it.status === "confirmed");
  const unclear = catItems.filter((it) => it.status === "unclear");
  const hasUnresolvedConflict = (conflicts || []).some(
    (c) => c.category === cat && !c.resolved_choice
  );

  if (hasUnresolvedConflict) {
    return {
      ...field,
      value: field.manuallyEdited ? field.value : fallbackValue,
      status: "unclear",
      note: "Conflicting statements found. Choose one in Conflict Review.",
      evidence: [],
      item_ids: catItems.map((it) => it.id),
    };
  }

  if (overrideValue !== null) {
    return {
      ...field,
      value: field.manuallyEdited ? field.value : overrideValue,
      status: "confirmed",
      note: null,
      evidence: [overrideValue],
      item_ids: catItems.map((it) => it.id),
    };
  }

  const uniqueVals = [];
  for (const it of confirmed) {
    if (!uniqueVals.includes(it.text)) {
      uniqueVals.push(it.text);
    }
  }

  const nextValue = uniqueVals.length > 0 ? uniqueVals.join("; ") : fallbackValue;
  const status = confirmed.length > 0 ? "confirmed" : unclear.length > 0 ? "unclear" : "missing";
  const evidence = [];
  for (const it of confirmed) {
    if (it.quote && !evidence.includes(it.quote)) {
      evidence.push(it.quote);
    }
  }
  const noteParts = unclear
    .filter((it) => it.quote && it.reason)
    .map((it) => `Client said \u201c${it.quote}\u201d: ${it.reason}`);

  return {
    ...field,
    value: field.manuallyEdited ? field.value : nextValue,
    status,
    note: noteParts.length > 0 ? noteParts.join(" ") : null,
    evidence,
    item_ids: catItems.map((it) => it.id),
  };
}

function addConfirmedChecklistEntry(checklist, item) {
  const group = DELIVERABLE_CATS.has(item.category) ? "deliverables" : "agreed";
  const text = group === "deliverables" ? item.text : `${item.label}: ${item.text}`;
  const exists = checklist.some((c) => c.item_id === item.id || c.text === text);
  if (exists) return checklist;

  return [
    ...checklist,
    {
      id: `c-r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      group,
      text,
      checked: false,
      item_id: item.id,
    },
  ];
}

/**
 * Apply an accepted client-reply proposal into workspace items, brief, checklist, and questions.
 */
export function applyReplyProposal(state, proposal) {
  const newItem = proposal.item;
  const cat = newItem.category;
  const fieldId = cat === "constraint" ? "constraints" : cat;

  let nextItems = [...state.items];
  if (proposal.action === "resolve" && proposal.target_item_id) {
    nextItems = nextItems.filter((it) => it.id !== proposal.target_item_id);
  }
  if (!nextItems.some((it) => it.id === newItem.id)) {
    nextItems.push(newItem);
  }

  let nextChecklist = state.checklist.filter((c) => c.item_id !== proposal.target_item_id);
  if (newItem.status === "confirmed") {
    const hasConflict = (state.conflicts || []).some(
      (cf) => cf.category === cat && !cf.resolved_choice
    );
    if (!hasConflict) {
      nextChecklist = addConfirmedChecklistEntry(nextChecklist, newItem);
    }
  } else if (newItem.status === "unclear") {
    nextChecklist = [
      ...nextChecklist,
      {
        id: `c-u-${Date.now()}`,
        group: "decisions",
        text: `Confirm ${newItem.label}: ${newItem.reason || newItem.text}`,
        checked: false,
        item_id: newItem.id,
      },
    ];
  }

  const nextQuestions =
    newItem.status === "confirmed"
      ? state.questions.filter((q) => q.item_id !== proposal.target_item_id)
      : state.questions;

  const nextBriefFields = state.briefFields.map((field) =>
    field.id === fieldId ? syncCategoryBrief(field, nextItems, state.conflicts) : field
  );

  return {
    ...state,
    items: nextItems,
    briefFields: nextBriefFields,
    checklist: nextChecklist,
    questions: nextQuestions,
  };
}

/**
 * Resolve a detected conflict by user choice ("a" | "b" | "custom").
 */
export function resolveConflict(state, conflictId, choice, customValue = "") {
  const targetConflict = (state.conflicts || []).find((c) => c.id === conflictId);
  if (!targetConflict) return state;

  const cat = targetConflict.category;
  const fieldId = cat === "constraint" ? "constraints" : cat;
  const trimmedCustom = (customValue || "").trim();
  const chosenOpt = choice === "a" ? targetConflict.option_a : targetConflict.option_b;
  const rejectedOpt = choice === "a" ? targetConflict.option_b : targetConflict.option_a;

  const nextConflicts = state.conflicts.map((c) =>
    c.id === conflictId
      ? {
          ...c,
          resolved_choice: choice,
          custom_value: choice === "custom" ? trimmedCustom : null,
        }
      : c
  );

  let nextItems = [...state.items];
  let overrideValue = null;

  if (choice === "custom" && trimmedCustom) {
    nextItems = nextItems.filter(
      (it) =>
        it.id !== targetConflict.option_a?.item_id &&
        it.id !== targetConflict.option_b?.item_id
    );
    const customItem = {
      id: `cf-custom-${conflictId}`,
      category: cat,
      label: targetConflict.label,
      text: trimmedCustom,
      status: "confirmed",
      quote: chosenOpt?.quote || null,
      quote_start: null,
      quote_end: null,
      reason: null,
      priority: null,
      source: "request",
    };
    nextItems.push(customItem);
    overrideValue = trimmedCustom;
  } else if (chosenOpt) {
    nextItems = nextItems.filter((it) => it.id !== rejectedOpt?.item_id);
    if (chosenOpt.item_id && !nextItems.some((it) => it.id === chosenOpt.item_id)) {
      nextItems.push({
        id: chosenOpt.item_id,
        category: cat,
        label: targetConflict.label,
        text: chosenOpt.text,
        status: "confirmed",
        quote: chosenOpt.quote,
        quote_start: chosenOpt.quote_start ?? null,
        quote_end: chosenOpt.quote_end ?? null,
        reason: null,
        priority: null,
        source: chosenOpt.source || "request",
      });
    }
  }

  let nextChecklist = state.checklist.filter(
    (c) =>
      c.item_id !== targetConflict.option_a?.item_id &&
      c.item_id !== targetConflict.option_b?.item_id &&
      !(c.group === "decisions" && c.text.startsWith(`Resolve ${targetConflict.label} conflict`))
  );

  const chosenText = choice === "custom" ? trimmedCustom : chosenOpt?.text;
  if (chosenText) {
    nextChecklist = addConfirmedChecklistEntry(nextChecklist, {
      id: choice === "custom" ? `cf-custom-${conflictId}` : chosenOpt.item_id,
      category: cat,
      label: targetConflict.label,
      text: chosenText,
    });
  }

  const nextQuestions = state.questions.filter(
    (q) =>
      q.item_id !== targetConflict.option_a?.item_id &&
      q.item_id !== targetConflict.option_b?.item_id
  );

  const nextBriefFields = state.briefFields.map((field) =>
    field.id === fieldId
      ? syncCategoryBrief(field, nextItems, nextConflicts, overrideValue)
      : field
  );

  return {
    ...state,
    items: nextItems,
    conflicts: nextConflicts,
    briefFields: nextBriefFields,
    checklist: nextChecklist,
    questions: nextQuestions,
  };
}

/**
 * Promote an unused sentence into a quoted Confirmed or Unclear Note item.
 */
export function promoteUnusedLine(state, unusedLine, asStatus = "confirmed") {
  if (!unusedLine) return state;

  const isUnclear = asStatus === "unclear";
  const newItem = {
    id: `u-item-${unusedLine.id}`,
    category: "other",
    label: "Note",
    text: unusedLine.text,
    status: isUnclear ? "unclear" : "confirmed",
    quote: unusedLine.text,
    quote_start: unusedLine.start,
    quote_end: unusedLine.end,
    reason: isUnclear ? "Flagged from unquoted text for client confirmation." : null,
    priority: isUnclear ? "P2" : null,
    source: unusedLine.source || "request",
  };

  const nextItems = [...state.items, newItem];
  const nextUnused = (state.unusedLines || []).filter((u) => u.id !== unusedLine.id);

  let nextChecklist = state.checklist;
  if (isUnclear) {
    nextChecklist = [
      ...nextChecklist,
      {
        id: `c-ul-${unusedLine.id}`,
        group: "decisions",
        text: `Confirm Note: ${unusedLine.text}`,
        checked: false,
        item_id: newItem.id,
      },
    ];
  } else {
    nextChecklist = addConfirmedChecklistEntry(nextChecklist, newItem);
  }

  return {
    ...state,
    items: nextItems,
    unusedLines: nextUnused,
    checklist: nextChecklist,
  };
}

/**
 * Dismiss an unused line without adding an item.
 */
export function dismissUnusedLine(state, unusedId) {
  return {
    ...state,
    unusedLines: (state.unusedLines || []).filter((u) => u.id !== unusedId),
  };
}
