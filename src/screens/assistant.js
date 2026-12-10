import '../styles/assistant.css';
import { requestDraft, messageForStatus, MESSAGES } from '../lib/letter-client.js';
import { noticeHtml, saveFormHtml, resetSave, setupAssistantSave } from './assistant-save.js';

const MAX_INPUT_CHARS = 4000; // the same limit as the function (rule 12)

// Nothing typed in the inputs is saved (D14). The letter is saved only
// when the user presses Save to My Space (rule 14).
export function assistantScreen() {
  resetSave();
  return `
    <h1 class="page-title">Letter Assistant</h1>
    <div id="assistant-notice">${noticeHtml()}</div>

    <div class="tabs" role="tablist" aria-label="Mode">
      <button class="tabs__tab" type="button" role="tab" id="tab-draft" aria-selected="true" aria-controls="panel-draft">Draft</button>
    </div>

    <section class="assistant-panel" id="panel-draft" role="tabpanel" aria-labelledby="tab-draft">
      <div class="assistant-row">
        <div class="assistant-field">
          <label class="assistant-label" for="opportunity">Target opportunity <span class="assistant-required">(required)</span></label>
          <p class="assistant-hint" id="opportunity-hint">The scholarship or program you're applying to.</p>
          <input class="assistant-input" id="opportunity" type="text" required aria-describedby="opportunity-hint" placeholder="DAAD EPOS Master's Scholarship">
        </div>
        <div class="assistant-field">
          <label class="assistant-label" for="field">Field</label>
          <p class="assistant-hint" id="field-hint">Your study area.</p>
          <input class="assistant-input" id="field" type="text" aria-describedby="field-hint" placeholder="Artificial intelligence">
        </div>
      </div>

      <div class="assistant-field">
        <label class="assistant-label" for="key-points">Key points about you <span class="assistant-required">(required)</span></label>
        <p class="assistant-hint" id="key-points-hint">Your degree, projects, and why you want this. Don't include ID numbers, phone numbers, or addresses.</p>
        <textarea class="assistant-input assistant-textarea" id="key-points" rows="5" required aria-describedby="key-points-hint char-count"></textarea>
        <p class="assistant-count" id="char-count">0 / 4,000 characters</p>
      </div>

      <div class="assistant-actions">
        <button class="button" type="button" id="generate" disabled>Generate</button>
        <p class="assistant-status" id="assistant-status" role="status"></p>
      </div>
    </section>

    <p class="assistant-error" id="assistant-error" role="alert" aria-live="assertive"></p>

    <section class="assistant-panel">
      <label class="assistant-label" for="editor">Your letter</label>
      <textarea class="assistant-input assistant-textarea" id="editor" rows="14" placeholder="Your letter will appear here. You can edit it freely."></textarea>
      <div class="assistant-actions">
        <button class="button button--secondary" type="button" id="copy" disabled>Copy</button>
        <p class="assistant-status" id="copy-status" role="status"></p>
      </div>
      ${saveFormHtml()}
    </section>
  `;
}

function valueOf(id) {
  return document.getElementById(id)?.value.trim() ?? '';
}

function showError(message) {
  const error = document.getElementById('assistant-error');
  if (error) {
    error.innerHTML = message;
  }
}

// Shows how much of the 4,000-character limit the three inputs use.
function updateCount() {
  const count = document.getElementById('char-count');
  if (!count) return;
  const used = ['opportunity', 'field', 'key-points'].reduce((sum, id) => sum + valueOf(id).length, 0);
  count.textContent = `${used.toLocaleString('en')} / 4,000 characters`;
  count.classList.toggle('assistant-count--over', used > MAX_INPUT_CHARS);
}

// The letter appears as if being typed, over about 1.5 seconds. People who
// ask their device for less motion get the whole letter at once.
function typeOut(editor, text) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    editor.value = text;
    return Promise.resolve();
  }
  editor.readOnly = true;
  const step = Math.max(2, Math.ceil(text.length / 90));
  let shown = 0;
  return new Promise((resolve) => {
    const timer = setInterval(() => {
      shown += step;
      editor.value = text.slice(0, shown);
      editor.scrollTop = editor.scrollHeight;
      if (shown >= text.length) {
        clearInterval(timer);
        editor.readOnly = false;
        resolve();
      }
    }, 16);
  });
}

// Generate needs both required fields. Copy and Save need text in the editor.
export function updateButtons() {
  const generate = document.getElementById('generate');
  if (generate && generate.dataset.busy !== 'true') {
    generate.disabled = !valueOf('opportunity') || !valueOf('key-points');
    generate.textContent = valueOf('editor') ? 'Generate again' : 'Generate';
  }
  const empty = !valueOf('editor');
  for (const id of ['copy', 'save']) {
    const button = document.getElementById(id);
    if (button) {
      button.disabled = empty;
    }
  }
}

async function generateLetter() {
  const inputs = {
    opportunity: valueOf('opportunity'),
    field: valueOf('field'),
    keyPoints: valueOf('key-points'),
  };
  if (!inputs.opportunity || !inputs.keyPoints) {
    showError(MESSAGES.missing);
    return;
  }
  if (inputs.opportunity.length + inputs.field.length + inputs.keyPoints.length > MAX_INPUT_CHARS) {
    showError(MESSAGES.tooLong);
    return;
  }

  const generate = document.getElementById('generate');
  generate.dataset.busy = 'true';
  generate.disabled = true;
  generate.textContent = 'Writing…';
  const status = document.getElementById('assistant-status');
  status.textContent = 'The assistant is writing your letter. This can take up to 10 seconds.';
  status.classList.add('assistant-status--busy');
  document.getElementById('editor').classList.add('assistant-editor--waiting');
  showError('');

  const result = await requestDraft(inputs);

  // The user may have left the screen while waiting.
  const editor = document.getElementById('editor');
  if (!editor) {
    return;
  }
  editor.classList.remove('assistant-editor--waiting');
  document.getElementById('assistant-status').classList.remove('assistant-status--busy');
  if (result.ok) {
    await typeOut(editor, result.text);
  } else {
    // The editor and inputs keep their text (R11).
    showError(messageForStatus(result.status));
  }
  generate.dataset.busy = 'false';
  document.getElementById('assistant-status').textContent = '';
  updateButtons();
}

async function copyLetter() {
  const copyStatus = document.getElementById('copy-status');
  try {
    await navigator.clipboard.writeText(document.getElementById('editor').value);
    copyStatus.textContent = 'Copied';
  } catch {
    copyStatus.textContent = "Couldn't copy. Select the text and copy it yourself.";
  }
}

// Called once from main.js. Listeners sit on the whole page,
// because the screen's HTML is replaced on every visit.
export function setupAssistant() {
  document.addEventListener('input', (event) => {
    if (['opportunity', 'key-points', 'editor'].includes(event.target.id)) {
      updateButtons();
    }
    if (['opportunity', 'field', 'key-points'].includes(event.target.id)) {
      updateCount();
    }
    if (event.target.id === 'editor') {
      document.getElementById('copy-status').textContent = '';
    }
  });

  document.addEventListener('click', (event) => {
    if (event.target.id === 'generate') {
      generateLetter();
    } else if (event.target.id === 'copy') {
      copyLetter();
    }
  });

  setupAssistantSave(showError);
}
