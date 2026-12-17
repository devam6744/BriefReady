import { describe, expect, it } from "vitest";
import { buildSegments } from "./highlight";

describe("buildSegments", () => {
  it("returns a single plain segment when there are no items", () => {
    expect(buildSegments("Build a modern website.", [])).toEqual([
      { text: "Build a modern website.", itemId: null, status: null },
    ]);
  });

  it("ignores missing items and items without offsets", () => {
    const items = [
      { id: "i1", status: "missing", quote_start: null, quote_end: null },
      { id: "i2", status: "confirmed", quote_start: null, quote_end: null },
    ];
    expect(buildSegments("Hello world", items)).toEqual([
      { text: "Hello world", itemId: null, status: null },
    ]);
  });

  it("picks the shortest covering span on overlapping items (Sample 1)", () => {
    const text = "Build a modern website quickly.";
    const items = [
      { id: "i1", status: "confirmed", quote_start: 0, quote_end: 22 },
      { id: "i2", status: "unclear", quote_start: 23, quote_end: 30 },
      { id: "i3", status: "unclear", quote_start: 8, quote_end: 14 },
    ];
    expect(buildSegments(text, items)).toEqual([
      { text: "Build a ", itemId: "i1", status: "confirmed" },
      { text: "modern", itemId: "i3", status: "unclear" },
      { text: " website", itemId: "i1", status: "confirmed" },
      { text: " ", itemId: null, status: null },
      { text: "quickly", itemId: "i2", status: "unclear" },
      { text: ".", itemId: null, status: null },
    ]);
  });

  it("handles adjacent spans cleanly without losing characters", () => {
    const text = "modernwebsite";
    const items = [
      { id: "i1", status: "unclear", quote_start: 0, quote_end: 6 },
      { id: "i2", status: "confirmed", quote_start: 6, quote_end: 13 },
    ];
    expect(buildSegments(text, items)).toEqual([
      { text: "modern", itemId: "i1", status: "unclear" },
      { text: "website", itemId: "i2", status: "confirmed" },
    ]);
  });

  it("handles UTF-16 emoji offsets accurately", () => {
    const text = "Hi 👋 build a website";
    // "👋" takes 2 UTF-16 code units: "Hi 👋 build a " = 14 units, "website" = 14..21
    const items = [{ id: "i1", status: "confirmed", quote_start: 14, quote_end: 21 }];
    expect(buildSegments(text, items)).toEqual([
      { text: "Hi 👋 build a ", itemId: null, status: null },
      { text: "website", itemId: "i1", status: "confirmed" },
    ]);
  });

  it("marks non-overlapping unused lines when showUnused is true and skips reply-source items", () => {
    const text = "Build a website. Send weekly CSV exports.";
    const items = [
      { id: "i1", status: "confirmed", quote_start: 8, quote_end: 15, source: "request" },
      { id: "r1", status: "confirmed", quote_start: 0, quote_end: 5, source: "reply" },
    ];
    const unused = [
      { id: "u1", text: "Send weekly CSV exports.", start: 17, end: 41, source: "request" },
    ];

    expect(buildSegments(text, items, unused, true)).toEqual([
      { text: "Build a ", itemId: null, status: null },
      { text: "website", itemId: "i1", status: "confirmed" },
      { text: ". ", itemId: null, status: null },
      { text: "Send weekly CSV exports.", itemId: null, unusedId: "u1", status: "unused" },
    ]);
  });
});
