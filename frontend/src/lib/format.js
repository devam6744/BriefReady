const CHECKLIST_GROUPS = [
  { id: "deliverables", title: "Deliverables" },
  { id: "agreed", title: "Agreed" },
  { id: "decisions", title: "Decisions needed" },
];

/**
 * Format editable brief fields for plain-text copying.
 * @param {Array<object>} fields
 * @param {boolean} includeQuotes
 * @returns {string}
 */
export function formatBrief(fields, includeQuotes) {
  const lines = [
    "PROJECT BRIEF (DRAFT)",
    "Items marked To be confirmed are not settled by the client's request.",
  ];

  for (const field of fields) {
    const noteSuffix = field.note ? ` (${field.note})` : "";
    lines.push(`${field.label}: ${field.value}${noteSuffix}`);
    if (includeQuotes && Array.isArray(field.evidence)) {
      for (const quote of field.evidence) {
        lines.push(`  Client said: \u201c${quote}\u201d`);
      }
    }
  }

  return lines.join("\n");
}

/**
 * Format editable brief fields as downloadable Markdown (.md).
 * @param {Array<object>} fields
 * @param {boolean} includeQuotes
 * @returns {string}
 */
export function formatBriefMarkdown(fields, includeQuotes) {
  const lines = [
    "# PROJECT BRIEF (DRAFT)",
    "",
    "> Items marked **To be confirmed** are not settled by the client's request.",
    "",
  ];

  for (const field of fields) {
    const noteSuffix = field.note ? ` *(${field.note})*` : "";
    lines.push(`- **${field.label}:** ${field.value}${noteSuffix}`);
    if (includeQuotes && Array.isArray(field.evidence)) {
      for (const quote of field.evidence) {
        lines.push(`  - Client said: \u201c${quote}\u201d`);
      }
    }
  }

  return lines.join("\n") + "\n";
}

/**
 * Format checklist entries grouped under Deliverables, Agreed, and Decisions needed.
 * @param {Array<object>} entries
 * @returns {string}
 */
export function formatChecklist(entries) {
  const sections = [];

  for (const group of CHECKLIST_GROUPS) {
    const groupEntries = entries.filter((e) => e.group === group.id);
    if (groupEntries.length === 0) continue;
    const lines = [group.title];
    for (const entry of groupEntries) {
      const mark = entry.checked ? "x" : " ";
      lines.push(`- [${mark}] ${entry.text}`);
    }
    sections.push(lines.join("\n"));
  }

  return sections.join("\n\n");
}

/**
 * Format numbered clarification questions.
 * @param {Array<object>} questions
 * @returns {string}
 */
export function formatQuestions(questions) {
  return questions.map((q, idx) => `${idx + 1}. ${q.text}`).join("\n");
}

/**
 * Format a polite client message containing the numbered questions.
 * @param {Array<object>} questions
 * @returns {string}
 */
export function formatClientMessage(questions) {
  if (!questions || questions.length === 0) {
    return "Hi, thanks for the details. Everything I need seems to be covered, so I'll prepare the scope and deliverables checklist.";
  }

  return [
    "Hi, before I start, I'd like to confirm a few details so we're aligned on the scope.",
    "",
    formatQuestions(questions),
    "",
    "Once these are clear, I can prepare a defined scope and deliverables checklist. Thank you!",
  ].join("\n");
}
