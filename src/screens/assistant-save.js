// The privacy notice and Save to My Space, for the Letter Assistant
// (tickets 04 and 07). Kept apart from assistant.js so each file stays
// under about 200 lines (rule 6).
import { getPrefs, setPrefs, saveDocument, MAX_TITLE_LENGTH } from '../storage.js';

export const STORAGE_FULL_MESSAGE =
  'Your browser storage is full. Export a backup, then delete old documents. <a href="#/space">Go to My Space</a>';
const BLOCKED_MESSAGE = "Your browser is blocking storage, so the letter can't be saved here.";
const TITLE_MESSAGE = 'Please give the document a title.';

// The document this editor saves into. Saving again updates it (no copies).
let currentDocId = null;

export function resetSave() {
  currentDocId = null;
}

// Full notice before first use, a short one after Got it (R18, rule 18).
export function noticeHtml() {
  if (getPrefs().assistantNoticeDismissed) {
    return `<p class="notice notice--short">Text you send goes to Google's AI service (Gemini). Don't include personal details.</p>`;
  }
  return `
    <div class="notice" role="note">
      <p class="notice__text"><strong>Before you start:</strong> the text you send to the assistant goes to a third-party AI service (Google Gemini) to write your letter. Nothing is stored on our side. Don't include ID numbers, phone numbers, or addresses.</p>
      <button class="button button--secondary" type="button" id="notice-ok">Got it</button>
    </div>`;
}

export function saveFormHtml() {
  return `
    <div class="save-form">
      <div class="assistant-field save-form__title">
        <label class="assistant-label" for="doc-title">Title for My Space</label>
        <input class="assistant-input" id="doc-title" type="text" maxlength="${MAX_TITLE_LENGTH}" placeholder="Letter for DAAD EPOS">
      </div>
      <button class="button" type="button" id="save" disabled>Save to My Space</button>
    </div>
    <p class="assistant-status" id="save-status" role="status"></p>`;
}

function saveLetter(showError) {
  const title = document.getElementById('doc-title').value.trim();
  const content = document.getElementById('editor').value;
  const status = document.getElementById('save-status');
  status.innerHTML = '';

  const result = saveDocument({
    id: currentDocId,
    title,
    kind: 'motivation-letter',
    content,
    opportunityId: null, // not linked for demo night (D16)
  });

  if (!result.ok) {
    if (result.error === 'title') {
      showError(TITLE_MESSAGE);
      document.getElementById('doc-title').focus();
    } else {
      // The editor text stays (design.md, S3 Error).
      showError(result.error === 'full' ? STORAGE_FULL_MESSAGE : BLOCKED_MESSAGE);
    }
    return;
  }
  showError('');
  currentDocId = result.document.id;
  status.innerHTML = 'Saved to My Space. <a href="#/space">Open My Space</a>';
}

export function setupAssistantSave(showError) {
  document.addEventListener('click', (event) => {
    if (event.target.id === 'save') {
      saveLetter(showError);
    } else if (event.target.id === 'notice-ok') {
      setPrefs({ ...getPrefs(), assistantNoticeDismissed: true });
      const notice = document.getElementById('assistant-notice');
      notice.innerHTML = noticeHtml();
      document.getElementById('opportunity')?.focus();
    }
  });

  // Editing after a save clears the "Saved" line, so it never looks
  // saved when it isn't.
  document.addEventListener('input', (event) => {
    if (event.target.id === 'editor' || event.target.id === 'doc-title') {
      const status = document.getElementById('save-status');
      if (status) {
        status.innerHTML = '';
      }
    }
  });
}
