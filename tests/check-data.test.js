import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { checkOpportunities } from '../scripts/check-data.js';

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));

describe('check-data (ticket 05)', () => {
  it('passes on the real data file', () => {
    expect(checkOpportunities(read('data/opportunities.json'))).toEqual([]);
  });

  it('catches one broken entry of each kind', () => {
    const problems = checkOpportunities(read('tests/fixtures/broken-opportunities.json')).join('\n');
    expect(problems).toMatch(/missing-fields.*missing "provider"/);
    expect(problems).toMatch(/bad-date.*invalid deadline/);
    expect(problems).toMatch(/duplicate id/);
    expect(problems).toMatch(/empty-nat.*empty/);
    expect(problems).toMatch(/mixed-nat.*mixes "ALL"/);
    expect(problems).toMatch(/unknown-code.*unknown nationality code FR/);
  });
});
