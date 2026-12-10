import { describe, it, expect } from 'vitest';
import { messageForStatus, MESSAGES } from '../src/lib/letter-client.js';

describe('messageForStatus (ticket 07)', () => {
  it('gives each failure its own message from design.md', () => {
    expect(messageForStatus(429)).toBe(MESSAGES.busy);
    expect(messageForStatus(504)).toBe(MESSAGES.timeout);
    expect(messageForStatus(413)).toBe(MESSAGES.tooLong);
    expect(messageForStatus(400)).toBe(MESSAGES.missing);
    expect(messageForStatus(0)).toBe(MESSAGES.offline);
    expect(messageForStatus(502)).toBe(MESSAGES.general);
  });

  it('tells the user their text is safe when the assistant is busy (D19)', () => {
    expect(MESSAGES.busy.endsWith('Your text is safe.')).toBe(true);
  });
});
