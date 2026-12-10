import { DEFAULT_NATIONALITY, isKnownNationality } from './nationalities.js';

// Rule 1: this is the only file that touches localStorage.
const PREFS_KEY = 'sof.v1.prefs';
const DOCUMENTS_KEY = 'sof.v1.documents';
const BACKUP_APP = 'scholarship-opportunity-finder';
const KINDS = ['motivation-letter', 'cv-text', 'other'];
export const MAX_TITLE_LENGTH = 100;

// When the browser blocks storage, the latest choice is kept here instead,
// so it still works for the current visit.
let memoryPrefs = null;

// Only a plain object counts as saved preferences. Anything else
// (a number, a string, a list) is ignored.
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    // Storage is blocked, or the saved text isn't valid JSON.
    return null;
  }
}

// "full" when the browser has no room left, "blocked" when it refuses storage.
function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (error) {
    const full = error?.name === 'QuotaExceededError' || error?.code === 22;
    return { ok: false, error: full ? 'full' : 'blocked' };
  }
}

// ---------- Preferences ----------

// Returns the saved preferences. An unknown or missing nationality
// becomes Jordan, with no message (design.md, S1 Error).
export function getPrefs() {
  const saved = memoryPrefs ?? readJson(PREFS_KEY);
  const prefs = isPlainObject(saved) ? saved : {};
  const nationality = isKnownNationality(prefs.nationality)
    ? prefs.nationality
    : DEFAULT_NATIONALITY;
  return { ...prefs, nationality };
}

// Saves the preferences. Returns false when the browser blocks storage.
export function setPrefs(prefs) {
  memoryPrefs = prefs;
  return writeJson(PREFS_KEY, prefs).ok;
}

// ---------- Documents (ticket 04) ----------

// True when the browser lets us read and write storage at all.
export function isStorageAvailable() {
  try {
    const probe = 'sof.v1.probe';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

function isDocument(value) {
  return (
    isPlainObject(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.content === 'string' &&
    KINDS.includes(value.kind) &&
    typeof value.updatedAt === 'string'
  );
}

// Saved documents, newest first. Unreadable data counts as empty
// (design.md, S4 Error: nothing crashes).
export function listDocuments() {
  const saved = readJson(DOCUMENTS_KEY);
  const documents = Array.isArray(saved) ? saved.filter(isDocument) : [];
  return documents.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getDocument(id) {
  return listDocuments().find((doc) => doc.id === id) ?? null;
}

// Saves a new document, or updates the one with the same id.
// Returns { ok: true, document } or { ok: false, error: 'title' | 'full' | 'blocked' }.
export function saveDocument(doc, now = new Date()) {
  const title = String(doc.title ?? '').trim();
  if (!title || title.length > MAX_TITLE_LENGTH) {
    return { ok: false, error: 'title' };
  }
  const documents = listDocuments();
  const existing = documents.find((d) => d.id === doc.id);
  const time = now.toISOString();
  const saved = {
    id: existing?.id ?? crypto.randomUUID(),
    title,
    kind: KINDS.includes(doc.kind) ? doc.kind : 'motivation-letter',
    content: String(doc.content ?? ''),
    opportunityId: doc.opportunityId ?? null,
    createdAt: existing?.createdAt ?? time,
    updatedAt: time,
  };
  const others = documents.filter((d) => d.id !== saved.id);
  const result = writeJson(DOCUMENTS_KEY, [saved, ...others]);
  return result.ok ? { ok: true, document: saved } : result;
}

// ---------- Backup (ticket 08) ----------

// The backup as a JSON string (data-model.md, section 5).
// The shortlist is deferred (D16), so it's always an empty list for now.
export function exportBackup(now = new Date()) {
  const backup = {
    app: BACKUP_APP,
    schemaVersion: 1,
    exportedAt: now.toISOString(),
    documents: listDocuments(),
    shortlist: [],
    prefs: getPrefs(),
  };
  return JSON.stringify(backup, null, 2);
}

// Merges a backup's text into this browser (data-model.md, section 5).
// Returns { ok: true, added, updated } or { ok: false, error: 'invalid' | 'full' | 'blocked' }.
export function importBackup(text) {
  let backup;
  try {
    backup = JSON.parse(text);
  } catch {
    return { ok: false, error: 'invalid' };
  }
  if (
    !isPlainObject(backup) ||
    backup.app !== BACKUP_APP ||
    backup.schemaVersion !== 1 ||
    !Array.isArray(backup.documents)
  ) {
    return { ok: false, error: 'invalid' };
  }

  const byId = new Map(listDocuments().map((doc) => [doc.id, doc]));
  let added = 0;
  let updated = 0;
  for (const doc of backup.documents.filter(isDocument)) {
    const current = byId.get(doc.id);
    if (!current) {
      added += 1;
      byId.set(doc.id, doc);
    } else if (doc.updatedAt > current.updatedAt) {
      updated += 1;
      byId.set(doc.id, doc);
    }
  }

  if (added + updated > 0) {
    const result = writeJson(DOCUMENTS_KEY, [...byId.values()]);
    if (!result.ok) {
      return result;
    }
  }

  // A backup without prefs leaves the current nationality alone.
  if (isPlainObject(backup.prefs)) {
    const next = { ...getPrefs() };
    if (isKnownNationality(backup.prefs.nationality)) {
      next.nationality = backup.prefs.nationality;
    }
    if (typeof backup.prefs.assistantNoticeDismissed === 'boolean') {
      next.assistantNoticeDismissed = backup.prefs.assistantNoticeDismissed;
    }
    setPrefs(next);
  }

  return { ok: true, added, updated };
}
