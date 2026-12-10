import { describe, it, expect, vi, afterEach } from 'vitest';

// A pretend localStorage. With quotaFull, every write fails like a full browser.
function fakeStorage({ quotaFull = false } = {}) {
  const data = {};
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      if (quotaFull) {
        const error = new Error('full');
        error.name = 'QuotaExceededError';
        throw error;
      }
      data[key] = String(value);
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

const blockedStorage = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
  removeItem: () => {
    throw new Error('blocked');
  },
};

async function loadStorage(storage) {
  vi.resetModules();
  vi.stubGlobal('localStorage', storage);
  return import('../src/storage.js');
}

const MONDAY = new Date('2026-12-07T10:00:00Z');
const TUESDAY = new Date('2026-12-08T10:00:00Z');

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('saveDocument (ticket 04)', () => {
  it('saves a new letter and lists it', async () => {
    const { saveDocument, listDocuments, getDocument } = await loadStorage(fakeStorage());
    const result = saveDocument({ title: 'DAAD letter', content: 'Dear committee', kind: 'motivation-letter' }, MONDAY);
    expect(result.ok).toBe(true);
    expect(listDocuments()).toHaveLength(1);
    expect(getDocument(result.document.id).content).toBe('Dear committee');
    expect(result.document.opportunityId).toBeNull();
  });

  it('updates the same document when saved again by id', async () => {
    const { saveDocument, listDocuments } = await loadStorage(fakeStorage());
    const first = saveDocument({ title: 'Letter', content: 'v1' }, MONDAY);
    const second = saveDocument({ id: first.document.id, title: 'Letter', content: 'v2' }, TUESDAY);
    expect(listDocuments()).toHaveLength(1);
    expect(second.document.content).toBe('v2');
    expect(second.document.createdAt).toBe(first.document.createdAt);
    expect(second.document.updatedAt).toBe(TUESDAY.toISOString());
  });

  it('lists the newest first', async () => {
    const { saveDocument, listDocuments } = await loadStorage(fakeStorage());
    saveDocument({ title: 'Old', content: 'a' }, MONDAY);
    saveDocument({ title: 'New', content: 'b' }, TUESDAY);
    expect(listDocuments().map((d) => d.title)).toEqual(['New', 'Old']);
  });

  it('refuses an empty or too long title', async () => {
    const { saveDocument } = await loadStorage(fakeStorage());
    expect(saveDocument({ title: '  ', content: 'x' }).error).toBe('title');
    expect(saveDocument({ title: 'a'.repeat(101), content: 'x' }).error).toBe('title');
  });

  it('reports full storage instead of throwing', async () => {
    const { saveDocument } = await loadStorage(fakeStorage({ quotaFull: true }));
    expect(saveDocument({ title: 'Letter', content: 'x' })).toEqual({ ok: false, error: 'full' });
  });

  it('reports blocked storage instead of throwing', async () => {
    const { saveDocument, listDocuments, isStorageAvailable } = await loadStorage(blockedStorage);
    expect(saveDocument({ title: 'Letter', content: 'x' })).toEqual({ ok: false, error: 'blocked' });
    expect(listDocuments()).toEqual([]);
    expect(isStorageAvailable()).toBe(false);
  });

  it('treats unreadable saved data as empty', async () => {
    const storage = fakeStorage();
    storage.data['sof.v1.documents'] = '{broken';
    const { listDocuments } = await loadStorage(storage);
    expect(listDocuments()).toEqual([]);
  });
});

describe('backup export and import (ticket 08)', () => {
  it('exports every document with the backup fields', async () => {
    const { saveDocument, exportBackup } = await loadStorage(fakeStorage());
    saveDocument({ title: 'Letter', content: 'x' }, MONDAY);
    const backup = JSON.parse(exportBackup(TUESDAY));
    expect(backup.app).toBe('scholarship-opportunity-finder');
    expect(backup.schemaVersion).toBe(1);
    expect(backup.documents).toHaveLength(1);
    expect(backup.shortlist).toEqual([]);
    expect(backup.prefs.nationality).toBe('JO');
  });

  it('restores into another browser, and a second import adds nothing', async () => {
    const first = await loadStorage(fakeStorage());
    first.saveDocument({ title: 'A', content: 'a' }, MONDAY);
    first.saveDocument({ title: 'B', content: 'b' }, MONDAY);
    const file = first.exportBackup();

    const second = await loadStorage(fakeStorage());
    expect(second.importBackup(file)).toEqual({ ok: true, added: 2, updated: 0 });
    expect(second.importBackup(file)).toEqual({ ok: true, added: 0, updated: 0 });
    expect(second.listDocuments()).toHaveLength(2);
  });

  it('keeps the version with the later updatedAt', async () => {
    const { saveDocument, exportBackup, importBackup, getDocument } = await loadStorage(fakeStorage());
    const saved = saveDocument({ title: 'A', content: 'old' }, MONDAY);
    const backup = JSON.parse(exportBackup());
    backup.documents[0] = { ...backup.documents[0], content: 'new', updatedAt: TUESDAY.toISOString() };
    expect(importBackup(JSON.stringify(backup))).toEqual({ ok: true, added: 0, updated: 1 });
    expect(getDocument(saved.document.id).content).toBe('new');
  });

  it('restores the nationality only when the file has prefs', async () => {
    const { importBackup, getPrefs } = await loadStorage(fakeStorage());
    const base = { app: 'scholarship-opportunity-finder', schemaVersion: 1, documents: [] };
    importBackup(JSON.stringify(base));
    expect(getPrefs().nationality).toBe('JO');
    importBackup(JSON.stringify({ ...base, prefs: { nationality: 'EG' } }));
    expect(getPrefs().nationality).toBe('EG');
  });

  it('rejects a file that is not a backup from this app', async () => {
    const { importBackup, listDocuments } = await loadStorage(fakeStorage());
    expect(importBackup('not json').error).toBe('invalid');
    expect(importBackup(JSON.stringify({ app: 'other', schemaVersion: 1, documents: [] })).error).toBe('invalid');
    expect(listDocuments()).toEqual([]);
  });
});
