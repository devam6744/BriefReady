export const STORAGE_KEY = "briefready_local_projects_v1";
export const ACTIVE_ID_KEY = "briefready_active_project_id_v1";
export const MAX_SAVED_PROJECTS = 15;

function getDefaultStorage() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage || null;
  } catch {
    return null;
  }
}

/**
 * Derive a short readable title from the client's request text (skipping pure greetings).
 * @param {string} inputText
 * @param {Array<object>} [items]
 * @returns {string}
 */
export function deriveProjectTitle(inputText, items = []) {
  const lines = String(inputText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/^(?:hi|hello|hey|dear)[\s!.,:]*$/i.test(l));

  const snippet = (lines[0] || String(inputText || "").trim()).replace(/\s+/g, " ");
  const deliverable = (items || []).find(
    (it) => it.category === "deliverable" && it.status === "confirmed" && it.text
  );

  const base = snippet
    ? snippet.length > 48
      ? `${snippet.slice(0, 45).trimEnd()}...`
      : snippet
    : deliverable?.text || "Untitled client draft";

  if (deliverable?.text && !base.toLowerCase().includes(deliverable.text.toLowerCase())) {
    const combined = `${deliverable.text} — ${base}`;
    return combined.length > 52 ? `${combined.slice(0, 49).trimEnd()}...` : combined;
  }
  return base;
}

/**
 * Load all saved local drafts sorted newest first.
 * @param {Storage|null} [store]
 * @returns {Array<object>}
 */
export function loadProjects(store = getDefaultStorage()) {
  if (!store) return [];
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p) => p && typeof p.id === "string" && typeof p.inputText === "string")
      .sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
  } catch {
    return [];
  }
}

/**
 * Load the last active project id, if any.
 * @param {Storage|null} [store]
 * @returns {string|null}
 */
export function loadActiveProjectId(store = getDefaultStorage()) {
  if (!store) return null;
  try {
    return store.getItem(ACTIVE_ID_KEY) || null;
  } catch {
    return null;
  }
}

/**
 * Set or clear active project id cleanly.
 * @param {string|null} projectId
 * @param {Storage|null} [store]
 */
export function setActiveProjectId(projectId, store = getDefaultStorage()) {
  if (!store) return;
  try {
    if (projectId) {
      store.setItem(ACTIVE_ID_KEY, projectId);
    } else {
      store.removeItem(ACTIVE_ID_KEY);
    }
  } catch {
    // Ignore storage quota / private-mode restrictions
  }
}

/**
 * Save or update a project draft snapshot in localStorage (up to MAX_SAVED_PROJECTS).
 * @param {object} snapshot
 * @param {Storage|null} [store]
 */
export function saveProjectSnapshot(snapshot, store = getDefaultStorage()) {
  const existing = loadProjects(store);
  const nowIso = snapshot.updatedAt || new Date().toISOString();
  const project = {
    ...snapshot,
    title: snapshot.title || deriveProjectTitle(snapshot.inputText, snapshot.items),
    updatedAt: nowIso,
  };

  const withoutCurrent = existing.filter((p) => p.id !== project.id);
  const updatedList = [project, ...withoutCurrent]
    .sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")))
    .slice(0, MAX_SAVED_PROJECTS);

  if (!store) {
    return { projects: updatedList, activeId: project.id, savedOk: false };
  }

  try {
    store.setItem(STORAGE_KEY, JSON.stringify(updatedList));
    store.setItem(ACTIVE_ID_KEY, project.id);
    return { projects: updatedList, activeId: project.id, savedOk: true };
  } catch {
    return { projects: existing, activeId: project.id, savedOk: false };
  }
}

/**
 * Remove one saved project draft from localStorage.
 * @param {string} projectId
 * @param {Storage|null} [store]
 */
export function deleteProject(projectId, store = getDefaultStorage()) {
  const next = loadProjects(store).filter((p) => p.id !== projectId);
  if (!store) return next;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(next));
    if (store.getItem(ACTIVE_ID_KEY) === projectId) {
      store.removeItem(ACTIVE_ID_KEY);
    }
  } catch {
    // Ignore storage failures
  }
  return next;
}

/**
 * Remove all saved project drafts and active pointer from localStorage.
 * @param {Storage|null} [store]
 */
export function clearAllProjects(store = getDefaultStorage()) {
  if (!store) return [];
  try {
    store.removeItem(STORAGE_KEY);
    store.removeItem(ACTIVE_ID_KEY);
  } catch {
    // Ignore storage failures
  }
  return [];
}
