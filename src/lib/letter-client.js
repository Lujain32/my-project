// Sends the Draft inputs to our letter function (D12).
// The browser never talks to Gemini directly (rule 2).

const CLIENT_TIMEOUT_MS = 12000; // D12: the browser gives up after 12 seconds

// Returns { ok: true, text } or { ok: false, status }.
// status 504 also covers the browser giving up after 12 seconds,
// and status 0 means no connection at all (offline).
export async function requestDraft(inputs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

  try {
    const response = await fetch('/api/letter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'draft', inputs }),
      signal: controller.signal,
    });
    if (!response.ok) {
      return { ok: false, status: response.status };
    }
    const data = await response.json();
    return { ok: true, text: data.text };
  } catch (error) {
    return { ok: false, status: error?.name === 'AbortError' ? 504 : 0 };
  } finally {
    clearTimeout(timer);
  }
}

// The message for each failure, word for word from design.md (S3 Error).
export const MESSAGES = {
  busy: 'The assistant is busy, try again in a few minutes. Your text is safe.',
  timeout: 'The assistant took too long to reply. Please try again.',
  tooLong: 'Your text is too long. Please keep it under 4,000 characters.',
  missing: 'Something is missing. Please fill in the required fields.',
  offline: "You seem to be offline. Your text is safe. Try again when you're connected.",
  general: 'Something went wrong. Your text is safe. Please try again.',
};

export function messageForStatus(status) {
  if (status === 429) return MESSAGES.busy;
  if (status === 504) return MESSAGES.timeout;
  if (status === 413) return MESSAGES.tooLong;
  if (status === 400) return MESSAGES.missing;
  if (status === 0) return MESSAGES.offline;
  return MESSAGES.general;
}
