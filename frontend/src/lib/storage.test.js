import { describe, expect, it } from "vitest";
import {
  MAX_SAVED_PROJECTS,
  clearAllProjects,
  deleteProject,
  deriveProjectTitle,
  loadActiveProjectId,
  loadProjects,
  saveProjectSnapshot,
} from "./storage";

function createMemoryStorage() {
  const data = new Map();
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, val) {
      data.set(key, String(val));
    },
    removeItem(key) {
      data.delete(key);
    },
  };
}

describe("localStorage project drafts helpers", () => {
  it("saves, loads, and updates a project snapshot by id while preserving fields", () => {
    const store = createMemoryStorage();
    const res1 = saveProjectSnapshot(
      {
        id: "proj-1",
        inputText: "Hi! Need a simple website for my bakery ASAP.",
        result: { mode: "ai", original_text: "Hi! Need a simple website for my bakery ASAP." },
        items: [{ id: "i1", status: "confirmed", text: "Website" }],
        briefFields: [{ id: "deliverable", value: "Bakery site (edited)", manuallyEdited: true }],
        checklist: [],
        questions: [],
        conflicts: [],
        unusedLines: [],
        replyText: "By 25 January",
        replyResult: null,
        replyDecisions: {},
      },
      store
    );

    expect(res1.savedOk).toBe(true);
    expect(res1.projects).toHaveLength(1);
    expect(res1.projects[0].title).toMatch(/website/i);
    expect(loadActiveProjectId(store)).toBe("proj-1");

    // Update existing project
    saveProjectSnapshot(
      {
        id: "proj-1",
        inputText: "Hi! Need a simple website for my bakery ASAP.",
        result: { mode: "ai", original_text: "Hi! Need a simple website for my bakery ASAP." },
        items: [{ id: "i1", status: "confirmed", text: "Website" }],
        briefFields: [{ id: "deliverable", value: "Updated Bakery Title", manuallyEdited: true }],
        checklist: [],
        questions: [],
        conflicts: [],
        unusedLines: [],
        replyText: "By 25 January. Budget ₹40,000.",
        replyResult: { mode: "ai", proposals: [] },
        replyDecisions: {},
      },
      store
    );

    const loaded = loadProjects(store);
    expect(loaded).toHaveLength(1);
    expect(loaded[0].briefFields[0].value).toBe("Updated Bakery Title");
    expect(loaded[0].replyText).toBe("By 25 January. Budget ₹40,000.");
  });

  it("caps stored projects at MAX_SAVED_PROJECTS keeping newest entries", () => {
    const store = createMemoryStorage();
    for (let i = 1; i <= MAX_SAVED_PROJECTS + 3; i += 1) {
      saveProjectSnapshot(
        {
          id: `proj-${i}`,
          inputText: `Client project request number ${i} details.`,
          result: { original_text: `Client project request number ${i} details.` },
          items: [],
          briefFields: [],
          checklist: [],
          questions: [],
          conflicts: [],
          unusedLines: [],
          updatedAt: new Date(1700000000000 + i * 1000).toISOString(),
        },
        store
      );
    }

    const loaded = loadProjects(store);
    expect(loaded).toHaveLength(MAX_SAVED_PROJECTS);
    expect(loaded[0].id).toBe(`proj-${MAX_SAVED_PROJECTS + 3}`);
    expect(loaded.some((p) => p.id === "proj-1")).toBe(false);
  });

  it("deletes one project and clears active id if active, and clearAll removes everything", () => {
    const store = createMemoryStorage();
    saveProjectSnapshot({ id: "p1", inputText: "Project one request text.", items: [] }, store);
    saveProjectSnapshot({ id: "p2", inputText: "Project two request text.", items: [] }, store);

    expect(loadActiveProjectId(store)).toBe("p2");
    const remaining = deleteProject("p2", store);
    expect(remaining.map((p) => p.id)).toEqual(["p1"]);
    expect(loadActiveProjectId(store)).toBeNull();

    clearAllProjects(store);
    expect(loadProjects(store)).toEqual([]);
  });

  it("handles corrupted JSON or throwing storage gracefully without crashing", () => {
    const badJsonStore = {
      getItem: () => "{not valid json",
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {},
    };
    expect(loadProjects(badJsonStore)).toEqual([]);
    const res = saveProjectSnapshot({ id: "p1", inputText: "Build website quickly." }, badJsonStore);
    expect(res.savedOk).toBe(false);
  });

  it("derives readable project title from input text or confirmed deliverable", () => {
    expect(deriveProjectTitle("Hi!\nBuild a bakery website ASAP.", [])).toBe(
      "Build a bakery website ASAP."
    );
  });
});
