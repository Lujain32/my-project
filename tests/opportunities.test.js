import { describe, it, expect } from 'vitest';
import {
  daysUntil,
  deadlineText,
  isClosed,
  isClosingSoon,
  canApply,
  visibleOpportunities,
  isSafeUrl,
} from '../src/lib/opportunities.js';

// A fixed "today", so the tests give the same answer on any day.
const TODAY = new Date(2026, 10, 26); // 26 Nov 2026 (months start at 0)

function listing(deadline, eligibleNationalities = ['ALL']) {
  return { deadline, eligibleNationalities };
}

describe('deadline text', () => {
  it('describes each kind of deadline', () => {
    expect(deadlineText(listing(null), TODAY)).toBe('Rolling deadline');
    expect(deadlineText(listing('2026-11-25'), TODAY)).toBe('Closed');
    expect(deadlineText(listing('2026-11-26'), TODAY)).toBe('Closes today');
    expect(deadlineText(listing('2026-11-27'), TODAY)).toBe('Closes tomorrow');
    expect(deadlineText(listing('2026-12-04'), TODAY)).toBe('Closes in 8 days');
  });

  it('counts days across a month end', () => {
    expect(daysUntil('2026-12-01', TODAY)).toBe(5);
  });
});

describe('closed check', () => {
  it('is closed only after the deadline day', () => {
    expect(isClosed(listing('2026-11-25'), TODAY)).toBe(true);
    expect(isClosed(listing('2026-11-26'), TODAY)).toBe(false);
    expect(isClosed(listing(null), TODAY)).toBe(false);
  });
});

describe('closing soon (D18)', () => {
  it('includes 0 and 10 days away, and not 11', () => {
    expect(isClosingSoon(listing('2026-11-26'), TODAY)).toBe(true); // 0 days
    expect(isClosingSoon(listing('2026-12-06'), TODAY)).toBe(true); // 10 days
    expect(isClosingSoon(listing('2026-12-07'), TODAY)).toBe(false); // 11 days
  });

  it('is never true for closed or rolling deadlines', () => {
    expect(isClosingSoon(listing('2026-11-25'), TODAY)).toBe(false);
    expect(isClosingSoon(listing(null), TODAY)).toBe(false);
  });
});

describe('nationality filter', () => {
  it('lets anyone apply to ["ALL"]', () => {
    expect(canApply(listing(null, ['ALL']), 'MR')).toBe(true);
  });

  it('checks the code against the list', () => {
    expect(canApply(listing(null, ['JO', 'EG']), 'JO')).toBe(true);
    expect(canApply(listing(null, ['JO', 'EG']), 'SA')).toBe(false);
  });

  it('hides closed listings unless Show closed is on', () => {
    const list = [listing('2027-01-15', ['JO']), listing('2026-11-01', ['JO']), listing(null, ['SA'])];
    expect(visibleOpportunities(list, { nationality: 'JO', showClosed: false, today: TODAY })).toHaveLength(1);
    expect(visibleOpportunities(list, { nationality: 'JO', showClosed: true, today: TODAY })).toHaveLength(2);
  });
});

describe('official link check', () => {
  it('accepts https links only', () => {
    expect(isSafeUrl('https://www.daad.de/')).toBe(true);
    expect(isSafeUrl('http://example.org/')).toBe(false);
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl(undefined)).toBe(false);
  });
});

describe('filters and keyword search (ticket 06)', () => {
  const list = [
    { title: 'Machine Learning Fellowship', provider: 'Uni A', summary: 'AI research.', fields: ['ai'], level: 'phd', funding: 'full', country: 'Germany', deadline: null, eligibleNationalities: ['ALL'] },
    { title: 'Cyber Internship', provider: 'Lab B', summary: 'Security work with MACHINE LEARNING tools.', fields: ['cybersecurity'], level: 'internship', funding: 'partial', country: 'Canada', deadline: null, eligibleNationalities: ['ALL'] },
    { title: 'Data Masters', provider: 'Uni C', summary: 'Data science degree.', fields: ['data-science', 'ai'], level: 'masters', funding: 'full', country: 'Germany', deadline: null, eligibleNationalities: ['ALL'] },
  ];
  const base = { nationality: 'JO', showClosed: false, today: TODAY };
  const titles = (filters) => visibleOpportunities(list, { ...base, filters }).map((o) => o.title);

  it('combines filters', () => {
    expect(titles({ field: 'ai', country: 'Germany', funding: 'full' })).toEqual(['Machine Learning Fellowship', 'Data Masters']);
    expect(titles({ field: 'ai', level: 'masters' })).toEqual(['Data Masters']);
  });

  it('matches a keyword in the title or summary, ignoring case', () => {
    expect(titles({ keyword: 'machine learning' })).toEqual(['Machine Learning Fellowship', 'Cyber Internship']);
    expect(titles({ keyword: 'uni c' })).toEqual(['Data Masters']);
  });

  it('shows everything with no filters', () => {
    expect(titles(undefined)).toHaveLength(3);
  });
});
