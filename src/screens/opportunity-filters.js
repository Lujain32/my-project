// The controls above the list on S1 (tickets 02 and 06).
// Kept apart from opportunities.js so each file stays under about 200 lines (rule 6).
import { NATIONALITIES } from '../nationalities.js';
import { escapeHtml } from '../lib/html.js';

export const FIELD_LABELS = {
  ai: 'Artificial intelligence',
  'computer-science': 'Computer science',
  'data-science': 'Data science',
  'software-engineering': 'Software engineering',
  cybersecurity: 'Cybersecurity',
  'information-technology': 'Information technology',
};

export const LEVEL_LABELS = {
  masters: "Master's",
  phd: 'PhD',
  internship: 'Internship',
  training: 'Training',
};

const FUNDING_LABELS = { full: 'Fully funded', partial: 'Partially funded' };

function options(labels, selected, anyLabel) {
  const items = Object.entries(labels).map(
    ([value, label]) =>
      `<option value="${escapeHtml(value)}"${value === selected ? ' selected' : ''}>${escapeHtml(label)}</option>`,
  );
  return `<option value="">${anyLabel}</option>${items.join('')}`;
}

function select(id, label, optionsHtml) {
  return `
    <div class="field">
      <label class="field__label" for="${id}">${label}</label>
      <select class="field__select" id="${id}">${optionsHtml}</select>
    </div>`;
}

export function filtersHtml({ nationality, filters, countries }) {
  const nationalityOptions = NATIONALITIES.map(
    (n) => `<option value="${n.code}"${n.code === nationality ? ' selected' : ''}>${n.name}</option>`,
  ).join('');
  const countryLabels = Object.fromEntries(countries.map((c) => [c, c]));

  return `
    <div class="controls">
      <div class="controls__row">
        ${select('nationality', 'My nationality', nationalityOptions)}
        <div class="field field--search">
          <label class="field__label" for="keyword">Search</label>
          <input class="field__select" id="keyword" type="search" value="${escapeHtml(filters.keyword)}" placeholder="e.g. machine learning">
        </div>
      </div>
      <div class="controls__row">
        ${select('filter-field', 'Field', options(FIELD_LABELS, filters.field, 'Any field'))}
        ${select('filter-level', 'Level', options(LEVEL_LABELS, filters.level, 'Any level'))}
        ${select('filter-funding', 'Funding', options(FUNDING_LABELS, filters.funding, 'Any funding'))}
        ${select('filter-country', 'Country', options(countryLabels, filters.country, 'Any country'))}
        <button class="button button--secondary" type="button" id="clear-filters">Clear filters</button>
        <label class="check"><input type="checkbox" id="show-closed"> Show closed</label>
      </div>
    </div>`;
}

// Which filter each control sets.
export const FILTER_IDS = {
  'filter-field': 'field',
  'filter-level': 'level',
  'filter-funding': 'funding',
  'filter-country': 'country',
  keyword: 'keyword',
};
