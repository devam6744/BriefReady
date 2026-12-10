import { describe, expect, it } from "vitest";
import {
  formatBrief,
  formatBriefMarkdown,
  formatChecklist,
  formatClientMessage,
  formatQuestions,
} from "./format";

describe("formatBrief", () => {
  const fields = [
    {
      id: "deliverable",
      label: "Project type",
      value: "Website",
      evidence: ["Build a modern website"],
      note: null,
    },
    {
      id: "deadline",
      label: "Deadline",
      value: "To be confirmed",
      evidence: [],
      note: "Client said “quickly”: 'quickly' does not give a date.",
    },
  ];

  it("formats brief with quotes and notes when includeQuotes is true", () => {
    expect(formatBrief(fields, true)).toBe(
      [
        "PROJECT BRIEF (DRAFT)",
        "Items marked To be confirmed are not settled by the client's request.",
        "Project type: Website",
        "  Client said: “Build a modern website”",
        "Deadline: To be confirmed (Client said “quickly”: 'quickly' does not give a date.)",
      ].join("\n")
    );
  });

  it("omits evidence quote lines when includeQuotes is false", () => {
    expect(formatBrief(fields, false)).toBe(
      [
        "PROJECT BRIEF (DRAFT)",
        "Items marked To be confirmed are not settled by the client's request.",
        "Project type: Website",
        "Deadline: To be confirmed (Client said “quickly”: 'quickly' does not give a date.)",
      ].join("\n")
    );
  });

  it("formats brief as Markdown for .md download", () => {
    const md = formatBriefMarkdown(fields, true);
    expect(md).toContain("# PROJECT BRIEF (DRAFT)");
    expect(md).toContain("- **Project type:** Website");
    expect(md).toContain("  - Client said: “Build a modern website”");
  });
});

describe("formatChecklist", () => {
  it("groups entries with markdown checkboxes and headings", () => {
    const entries = [
      { id: "c1", group: "deliverables", text: "Website", checked: true },
      { id: "c2", group: "agreed", text: "Budget: $500", checked: false },
      { id: "c3", group: "decisions", text: "Confirm Deadline", checked: false },
    ];
    expect(formatChecklist(entries)).toBe(
      [
        "Deliverables",
        "- [x] Website",
        "",
        "Agreed",
        "- [ ] Budget: $500",
        "",
        "Decisions needed",
        "- [ ] Confirm Deadline",
      ].join("\n")
    );
  });
});

describe("formatQuestions and formatClientMessage", () => {
  const questions = [
    { id: "q1", text: "What exact date do you need this delivered by?" },
    { id: "q2", text: "What budget range do you have in mind?" },
  ];

  it("numbers questions starting from 1", () => {
    expect(formatQuestions(questions)).toBe(
      [
        "1. What exact date do you need this delivered by?",
        "2. What budget range do you have in mind?",
      ].join("\n")
    );
  });

  it("wraps questions in a polite client message", () => {
    expect(formatClientMessage(questions)).toBe(
      [
        "Hi, before I start, I'd like to confirm a few details so we're aligned on the scope.",
        "",
        "1. What exact date do you need this delivered by?",
        "2. What budget range do you have in mind?",
        "",
        "Once these are clear, I can prepare a defined scope and deliverables checklist. Thank you!",
      ].join("\n")
    );
  });

  it("returns complete message when there are no questions", () => {
    expect(formatClientMessage([])).toBe(
      "Hi, thanks for the details. Everything I need seems to be covered, so I'll prepare the scope and deliverables checklist."
    );
  });
});
