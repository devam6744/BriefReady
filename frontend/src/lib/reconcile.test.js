import { describe, expect, it } from "vitest";
import {
  applyReplyProposal,
  promoteUnusedLine,
  resolveConflict,
} from "./reconcile";

function makeBaseState() {
  return {
    items: [
      {
        id: "i1",
        category: "deliverable",
        label: "Project type",
        text: "Website",
        status: "confirmed",
        quote: "website",
        quote_start: 15,
        quote_end: 22,
        reason: null,
        priority: null,
        source: "request",
      },
      {
        id: "i2",
        category: "deadline",
        label: "Deadline",
        text: "To be confirmed",
        status: "missing",
        quote: null,
        quote_start: null,
        quote_end: null,
        reason: "No delivery date is given.",
        priority: "P1",
        source: "request",
      },
    ],
    briefFields: [
      {
        id: "deliverable",
        label: "Project type",
        value: "Custom marketing website (edited)",
        manuallyEdited: true,
        status: "confirmed",
        note: null,
        evidence: ["website"],
        item_ids: ["i1"],
      },
      {
        id: "deadline",
        label: "Deadline",
        value: "To be confirmed",
        status: "missing",
        note: null,
        evidence: [],
        item_ids: ["i2"],
      },
    ],
    checklist: [
      { id: "c1", group: "deliverables", text: "Website", checked: false, item_id: "i1" },
      { id: "c2", group: "decisions", text: "Confirm Deadline: No delivery date is given.", checked: false, item_id: "i2" },
    ],
    questions: [
      { id: "q1", text: "What exact date do you need this delivered by?", priority: "P1", item_id: "i2" },
    ],
    conflicts: [],
    unusedLines: [
      { id: "u1", text: "Send weekly CSV exports.", start: 35, end: 59, source: "request" },
    ],
  };
}

describe("reconcile helpers", () => {
  it("applies accepted reply proposal while preserving manually edited brief fields", () => {
    const state = makeBaseState();
    const proposal = {
      id: "p1",
      action: "resolve",
      target_item_id: "i2",
      conflict_id: null,
      item: {
        id: "r1",
        category: "deadline",
        label: "Deadline",
        text: "by 25 January",
        status: "confirmed",
        quote: "by 25 January",
        quote_start: 0,
        quote_end: 13,
        reason: null,
        priority: null,
        source: "reply",
      },
    };

    const next = applyReplyProposal(state, proposal);
    const deliverable = next.briefFields.find((f) => f.id === "deliverable");
    const deadline = next.briefFields.find((f) => f.id === "deadline");

    expect(deliverable.value).toBe("Custom marketing website (edited)");
    expect(deadline.value).toBe("by 25 January");
    expect(deadline.status).toBe("confirmed");
    expect(deadline.evidence).toEqual(["by 25 January"]);
    expect(next.questions.some((q) => q.item_id === "i2")).toBe(false);
    expect(next.checklist.some((c) => c.group === "agreed" && c.text.includes("by 25 January"))).toBe(true);
    expect(next.checklist.some((c) => c.item_id === "i2")).toBe(false);
  });

  it("resolves conflict only after user selects an option and updates brief cleanly", () => {
    const state = {
      items: [
        { id: "i1", category: "budget", label: "Budget", text: "₹25,000", status: "confirmed", quote: "₹25,000", source: "request" },
        { id: "r1", category: "budget", label: "Budget", text: "₹40,000", status: "confirmed", quote: "₹40,000", source: "reply" },
      ],
      briefFields: [
        {
          id: "budget",
          label: "Budget",
          value: "To be confirmed",
          status: "unclear",
          note: "Conflicting statements found. Choose one in Conflict Review.",
          evidence: [],
          item_ids: ["i1", "r1"],
        },
      ],
      checklist: [
        { id: "c1", group: "decisions", text: "Resolve Budget conflict: “₹25,000” vs “₹40,000”", checked: false, item_id: "i1" },
      ],
      questions: [
        { id: "q1", text: "You mentioned conflicting details for Budget: “₹25,000” and “₹40,000”.", priority: "P1", item_id: "i1" },
      ],
      conflicts: [
        {
          id: "cf1",
          category: "budget",
          label: "Budget",
          option_a: { item_id: "i1", text: "₹25,000", quote: "₹25,000", source: "request" },
          option_b: { item_id: "r1", text: "₹40,000", quote: "₹40,000", source: "reply" },
          resolved_choice: null,
          custom_value: null,
        },
      ],
      unusedLines: [],
    };

    const next = resolveConflict(state, "cf1", "b");
    expect(next.conflicts[0].resolved_choice).toBe("b");
    expect(next.briefFields[0].value).toBe("₹40,000");
    expect(next.briefFields[0].status).toBe("confirmed");
    expect(next.briefFields[0].evidence).toEqual(["₹40,000"]);
    expect(next.briefFields[0].note).toBeNull();
    expect(next.checklist.some((c) => c.group === "agreed" && c.text === "Budget: ₹40,000")).toBe(true);
    expect(next.questions).toEqual([]);
  });

  it("promotes an unused line to a confirmed or unclear note and removes it from unusedLines", () => {
    const state = makeBaseState();
    const next = promoteUnusedLine(state, state.unusedLines[0], "confirmed");
    expect(next.unusedLines).toEqual([]);
    expect(next.items.some((it) => it.quote === "Send weekly CSV exports." && it.status === "confirmed")).toBe(true);
    expect(next.checklist.some((c) => c.text.includes("Send weekly CSV exports."))).toBe(true);
  });
});
