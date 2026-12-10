// The welcome page (tickets 09 and 10): the logo, a short intro, three
// feature cards, a few numbers, and a see-through button into the app.
// The navigation bar is hidden here (see .is-welcome in welcome.css).
import '../styles/welcome.css';
import '../styles/welcome-cards.css';
import opportunities from '../../data/opportunities.json';
import { NATIONALITIES } from '../nationalities.js';

// Small outline icons, drawn inline so nothing loads from another site (rule 16).
const ICONS = {
  find: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  write: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/></svg>',
  keep: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
};

function feature(icon, title, text, delay) {
  return `
    <li class="welcome-card" style="--delay:${delay}ms">
      <span class="welcome-card__icon">${ICONS[icon]}</span>
      <h2 class="welcome-card__title">${title}</h2>
      <p class="welcome-card__text">${text}</p>
    </li>`;
}

export function welcomeScreen() {
  return `
    <section class="welcome">
      <div class="welcome__glow" aria-hidden="true"></div>
      <div class="welcome__inner">
        <h1 class="welcome__logo">
          <img src="/logo-lockup.png" alt="Scholaroo, سكولارو" width="900" height="407">
        </h1>
        <p class="welcome__tagline">Find your scholarship</p>
        <p class="welcome__lead">Funded scholarships and internships for IT and AI students in Jordan and the Arab world, with an AI assistant for your motivation letter.</p>

        <a class="welcome__button" href="#/opportunities">Get started <span class="welcome__arrow" aria-hidden="true">→</span></a>

        <ul class="welcome__stats" aria-label="Scholaroo in numbers">
          <li><strong>${opportunities.length}</strong> funded opportunities</li>
          <li><strong>${NATIONALITIES.length}</strong> Arab nationalities</li>
          <li><strong>0</strong> accounts needed</li>
        </ul>

        <ul class="welcome__cards">
          ${feature('find', 'Find', 'Only the opportunities your nationality can actually apply to, each checked on its official page.', 0)}
          ${feature('write', 'Write', 'A first draft of your motivation letter in your own voice, built only from your real facts.', 120)}
          ${feature('keep', 'Keep', 'Every letter saved in My Space on your own device, with a backup you control.', 240)}
        </ul>

        <p class="welcome__foot">Made by Lujain · IEEE WIE JS Mentorship 2026 · Free</p>
      </div>
    </section>
  `;
}
