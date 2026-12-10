// S4 My Space (tickets 04 and 08): the saved documents, opening one,
// and the backup. Everything lives in this browser only (D1).
import '../styles/space.css';
import {
  listDocuments,
  getDocument,
  isStorageAvailable,
  exportBackup,
  importBackup,
} from '../storage.js';
import { escapeHtml } from '../lib/html.js';

const KIND_LABELS = {
  'motivation-letter': 'Motivation letter',
  'cv-text': 'CV text',
  other: 'Other',
};

function editedText(iso) {
  const date = new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `Edited ${date}`;
}

function documentRow(doc) {
  return `
    <li class="doc-row">
      <div>
        <p class="doc-row__title">${escapeHtml(doc.title)}</p>
        <p class="doc-row__meta">${KIND_LABELS[doc.kind]} · ${editedText(doc.updatedAt)}</p>
      </div>
      <button class="button button--secondary" type="button" data-open="${escapeHtml(doc.id)}">Open<span class="visually-hidden"> ${escapeHtml(doc.title)}</span></button>
    </li>`;
}

function documentsHtml() {
  const documents = listDocuments();
  if (documents.length === 0) {
    return `
      <div class="space-empty">
        <h2 class="space-empty__title">Start your first letter</h2>
        <p>Letters you save in the Letter Assistant appear here. Already have a backup? Import it above.</p>
        <a class="button" href="#/assistant">Open Letter Assistant</a>
      </div>`;
  }
  return `
    <h2 class="space-heading">Documents (${documents.length})</h2>
    <ul class="doc-list">${documents.map(documentRow).join('')}</ul>`;
}

function listHtml() {
  const available = isStorageAvailable();
  const hasDocuments = available && listDocuments().length > 0;
  return `
    <h1 class="page-title">My Space</h1>
    <div class="space-banner">
      <p class="space-banner__text">Your documents are saved only in this browser. Export a backup regularly.</p>
      <div class="space-banner__actions">
        <button class="button button--secondary" type="button" id="export"${hasDocuments ? '' : ' disabled'}>Export backup</button>
        <button class="button button--secondary" type="button" id="import"${available ? '' : ' disabled'}>Import backup</button>
        <input type="file" id="import-file" accept=".json,application/json" hidden>
      </div>
    </div>
    <p class="space-result" id="space-result" role="status"></p>
    <div id="space-documents">${
      available
        ? documentsHtml()
        : `<p class="space-error">Your browser is blocking storage, so documents can't be saved here. Try a normal (non-private) window.</p>`
    }</div>`;
}

// Read only for demo night (D16, D20): no Save on this view.
function documentHtml(doc) {
  return `
    <a class="space-back" href="#/space" id="space-back">← Back to My Space</a>
    <h1 class="page-title" id="doc-heading" tabindex="-1">${escapeHtml(doc.title)}</h1>
    <p class="doc-row__meta">${KIND_LABELS[doc.kind]} · ${editedText(doc.updatedAt)}</p>
    <div class="doc-view">${escapeHtml(doc.content)}</div>
    <div class="assistant-actions">
      <button class="button button--secondary" type="button" id="doc-copy">Copy</button>
      <p class="assistant-status" id="doc-copy-status" role="status"></p>
    </div>`;
}

export function spaceScreen() {
  return listHtml();
}

function showList(message, isError = false) {
  const main = document.getElementById('main');
  main.innerHTML = listHtml();
  const result = document.getElementById('space-result');
  result.textContent = message ?? '';
  result.classList.toggle('space-result--error', isError);
}

function downloadBackup() {
  const blob = new Blob([exportBackup()], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `scholaroo-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function readImport(file) {
  const button = document.getElementById('import');
  button.disabled = true;
  button.textContent = 'Importing…';
  const result = importBackup(await file.text());
  if (!result.ok) {
    const message =
      result.error === 'invalid'
        ? "This file isn't a backup from this app."
        : 'Your browser storage is full. Export a backup, then delete old documents.';
    showList(message, true);
    return;
  }
  const { added, updated } = result;
  const docs = (n) => (n === 1 ? '1 new document' : `${n} new documents`);
  const message =
    added + updated === 0
      ? 'Everything in this file is already here.'
      : `Imported ${docs(added)} and updated ${updated}.`;
  showList(message);
}

export function setupSpace() {
  document.addEventListener('click', async (event) => {
    const target = event.target.closest('button, a');
    if (!target) return;
    if (target.dataset.open) {
      const doc = getDocument(target.dataset.open);
      if (doc) {
        document.getElementById('main').innerHTML = documentHtml(doc);
        document.getElementById('doc-heading').focus();
      }
    } else if (target.id === 'space-back') {
      // The hash is already #/space, so no hashchange happens: redraw by hand.
      event.preventDefault();
      showList();
    } else if (target.id === 'doc-copy') {
      const status = document.getElementById('doc-copy-status');
      try {
        await navigator.clipboard.writeText(document.querySelector('.doc-view').textContent);
        status.textContent = 'Copied';
      } catch {
        status.textContent = "Couldn't copy. Select the text and copy it yourself.";
      }
    } else if (target.id === 'export') {
      downloadBackup();
    } else if (target.id === 'import') {
      document.getElementById('import-file').click();
    }
  });

  document.addEventListener('change', (event) => {
    if (event.target.id === 'import-file' && event.target.files[0]) {
      readImport(event.target.files[0]);
    }
  });
}
