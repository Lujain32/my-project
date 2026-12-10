import '../styles/opportunities.css';
import '../styles/cards.css';
import opportunities from '../../data/opportunities.json';
import { getPrefs, setPrefs } from '../storage.js';
import { escapeHtml } from '../lib/html.js';
import {
  visibleOpportunities,
  deadlineText,
  isClosed,
  isClosingSoon,
  formatDate,
  isSafeUrl,
  countriesIn,
  NO_FILTERS,
} from '../lib/opportunities.js';
import { filtersHtml, FILTER_IDS, LEVEL_LABELS } from './opportunity-filters.js';

// Not saved: filters and Show closed start empty on every visit.
// Nationality is a saved preference, not a filter.
let showClosed = false;
let filters = { ...NO_FILTERS };

function cardHtml(opportunity, today) {
  const closed = isClosed(opportunity, today);
  const soon = isClosingSoon(opportunity, today);
  const fullyFunded = opportunity.funding === 'full';

  return `
    <article class="card${closed ? ' card--closed' : ''}${soon ? ' card--soon' : ''}">
      <div class="card__badges">
        <span class="badge">${LEVEL_LABELS[opportunity.level] ?? escapeHtml(opportunity.level)}</span>
        <span class="badge${fullyFunded ? ' badge--success' : ''}">${fullyFunded ? 'Fully funded' : 'Partially funded'}</span>
        ${soon ? '<span class="badge badge--warning">Closing soon</span>' : ''}
        ${closed ? '<span class="badge badge--closed">Closed</span>' : ''}
      </div>
      <div>
        <h2 class="card__title">${escapeHtml(opportunity.title)}</h2>
        <p class="card__meta">${escapeHtml(opportunity.provider)} · ${escapeHtml(opportunity.country)}</p>
      </div>
      <p class="card__summary">${escapeHtml(opportunity.summary)}</p>
      ${opportunity.eligibilityNote ? `<p class="card__note">${escapeHtml(opportunity.eligibilityNote)}</p>` : ''}
      <p class="card__deadline${soon ? ' card__deadline--soon' : ''}">${deadlineText(opportunity, today)}${
        opportunity.deadline ? ` · ${formatDate(opportunity.deadline)}` : ''
      }</p>
      <div class="card__foot">
        ${
          isSafeUrl(opportunity.officialUrl)
            ? `<a class="card__link" href="${escapeHtml(opportunity.officialUrl)}" target="_blank" rel="noopener">
          Apply on official site <span aria-hidden="true">↗</span><span class="visually-hidden">(opens in a new tab)</span>
        </a>`
            : ''
        }
        <span class="card__verified">Last verified ${formatDate(opportunity.lastVerified)}</span>
      </div>
    </article>
  `;
}

function countText(count) {
  return count === 1 ? '1 opportunity' : `${count} opportunities`;
}

// The empty-state message, or '' when there are listings to show (design.md, S1 Empty).
function emptyHtml(visibleCount, nationality, today) {
  if (opportunities.length === 0) {
    return '<p class="empty">No opportunities have been added yet.</p>';
  }
  if (visibleCount > 0) {
    return '';
  }
  const closedWouldMatch =
    !showClosed &&
    visibleOpportunities(opportunities, { nationality, showClosed: true, today, filters }).length > 0;
  const message = closedWouldMatch
    ? 'No opportunities match. Try clearing a filter, or show closed ones.'
    : 'No opportunities match. Try clearing a filter.';
  return `<div class="empty"><p>${message}</p><button class="button button--secondary" type="button" id="clear-filters-empty">Clear filters</button></div>`;
}

function resultsHtml(nationality, today) {
  const visible = visibleOpportunities(opportunities, { nationality, showClosed, today, filters });
  const empty = emptyHtml(visible.length, nationality, today);
  return {
    count: visible.length,
    html: empty || `<div class="card-grid">${visible.map((o) => cardHtml(o, today)).join('')}</div>`,
  };
}

// Redraws only the count and the cards, not the controls, so keyboard
// focus stays on the control the user just changed.
function updateResults() {
  const countElement = document.getElementById('result-count');
  const resultsElement = document.getElementById('results');
  if (!countElement || !resultsElement) {
    return;
  }
  const { count, html } = resultsHtml(getPrefs().nationality, new Date());
  countElement.textContent = countText(count);
  resultsElement.innerHTML = html;
}

export function opportunitiesScreen() {
  showClosed = false;
  filters = { ...NO_FILTERS };
  const { nationality } = getPrefs();
  const { count, html } = resultsHtml(nationality, new Date());

  return `
    <header class="page-hero">
      <p class="page-hero__eyebrow">Scholaroo</p>
      <h1 class="page-hero__title">Find your scholarship</h1>
      <p class="page-hero__text">${opportunities.length} funded scholarships and internships for IT and AI students. Pick your nationality, and only what you can apply to shows. Every listing links to its official page.</p>
    </header>
    ${filtersHtml({ nationality, filters, countries: countriesIn(opportunities) })}
    <p class="result-count" id="result-count" aria-live="polite">${countText(count)}</p>
    <div id="results">${html}</div>
  `;
}

// Clear filters resets the four filters and the search, not nationality (ticket 06).
function clearFilters() {
  filters = { ...NO_FILTERS };
  for (const id of Object.keys(FILTER_IDS)) {
    const control = document.getElementById(id);
    if (control) control.value = '';
  }
  updateResults();
  document.getElementById('keyword')?.focus();
}

// Called once from main.js. One listener on the whole page handles the
// controls, because the screen's HTML is replaced on every visit.
export function setupOpportunities() {
  document.addEventListener('change', (event) => {
    const { id } = event.target;
    if (id === 'nationality') {
      setPrefs({ ...getPrefs(), nationality: event.target.value });
      updateResults();
    } else if (id === 'show-closed') {
      showClosed = event.target.checked;
      updateResults();
    } else if (FILTER_IDS[id] && id !== 'keyword') {
      filters = { ...filters, [FILTER_IDS[id]]: event.target.value };
      updateResults();
    }
  });

  // The keyword search updates as the user types.
  document.addEventListener('input', (event) => {
    if (event.target.id === 'keyword') {
      filters = { ...filters, keyword: event.target.value };
      updateResults();
    }
  });

  document.addEventListener('click', (event) => {
    if (event.target.id === 'clear-filters' || event.target.id === 'clear-filters-empty') {
      clearFilters();
    }
  });
}
