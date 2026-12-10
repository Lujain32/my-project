// npm run check-data: checks data/opportunities.json before it can ship (R20).
// It stops with an error naming the entry when something is wrong.
// Usage: node scripts/check-data.js [path-to-file]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { NATIONALITIES } from '../src/nationalities.js';

const REQUIRED = [
  'id', 'title', 'provider', 'level', 'fields', 'funding', 'country',
  'deadline', 'summary', 'requirements', 'officialUrl', 'lastVerified', 'eligibleNationalities',
];
const LEVELS = ['masters', 'phd', 'internship', 'training'];
const FUNDING = ['full', 'partial'];
const FIELDS = ['ai', 'computer-science', 'data-science', 'software-engineering', 'cybersecurity', 'information-technology'];
const CODES = NATIONALITIES.map((n) => n.code);

function isDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

// Returns a list of problems, each naming the entry. Empty means the data is fine.
export function checkOpportunities(list) {
  if (!Array.isArray(list)) return ['The file must hold a list of opportunities.'];
  const problems = [];
  const seen = new Set();

  list.forEach((o, index) => {
    const name = `Entry ${index + 1} (${o?.id ?? 'no id'})`;
    for (const key of REQUIRED) {
      if (!(key in (o ?? {}))) problems.push(`${name}: missing "${key}".`);
    }
    if (!o) return;
    if ('type' in o) problems.push(`${name}: "type" was removed (D13).`);
    if (seen.has(o.id)) problems.push(`${name}: duplicate id.`);
    seen.add(o.id);
    if ('level' in o && !LEVELS.includes(o.level)) problems.push(`${name}: unknown level "${o.level}".`);
    if ('funding' in o && !FUNDING.includes(o.funding)) problems.push(`${name}: unknown funding "${o.funding}".`);
    if ('fields' in o && (!Array.isArray(o.fields) || o.fields.length === 0 || o.fields.some((f) => !FIELDS.includes(f)))) {
      problems.push(`${name}: fields must be a non-empty list of the six allowed values.`);
    }
    if ('deadline' in o && o.deadline !== null && !isDate(o.deadline)) problems.push(`${name}: invalid deadline.`);
    if ('lastVerified' in o && !isDate(o.lastVerified)) problems.push(`${name}: invalid lastVerified.`);
    if ('officialUrl' in o && !String(o.officialUrl).startsWith('https://')) problems.push(`${name}: officialUrl must start with https://.`);

    const allowed = o.eligibleNationalities;
    if ('eligibleNationalities' in o) {
      if (!Array.isArray(allowed) || allowed.length === 0) {
        problems.push(`${name}: eligibleNationalities is empty.`);
      } else if (allowed.includes('ALL') && allowed.length > 1) {
        problems.push(`${name}: eligibleNationalities mixes "ALL" with codes.`);
      } else if (!allowed.includes('ALL')) {
        const unknown = allowed.filter((code) => !CODES.includes(code));
        if (unknown.length) problems.push(`${name}: unknown nationality code ${unknown.join(', ')}.`);
      }
    }
  });
  return problems;
}

// Runs only when called from the command line, not when a test imports it.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2] ?? 'data/opportunities.json';
  const problems = checkOpportunities(JSON.parse(readFileSync(file, 'utf8')));
  if (problems.length) {
    console.error(`check-data: ${problems.length} problem(s) in ${file}`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(`check-data: ${file} is fine.`);
}
