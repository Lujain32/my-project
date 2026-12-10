// The welcome page (ticket 09): the big logo, a short intro, and a
// see-through button into the app. Shown at #/ every time; the
// navigation bar is hidden here (see .is-welcome in welcome.css).
import '../styles/welcome.css';

export function welcomeScreen() {
  return `
    <section class="welcome">
      <h1 class="welcome__logo">
        <img src="/logo-large.png" alt="Scholaroo. Find your scholarship." width="960" height="500">
      </h1>
      <p class="welcome__lead">Funded scholarships and internships for IT and AI students in Jordan and the Arab world, in one place.</p>
      <ul class="welcome__points">
        <li><strong>Find</strong> opportunities your nationality can actually apply to.</li>
        <li><strong>Write</strong> a first draft of your motivation letter with AI, from your own facts.</li>
        <li><strong>Keep</strong> every letter safe in My Space, on your own device.</li>
      </ul>
      <a class="welcome__button" href="#/opportunities">Get started <span aria-hidden="true">→</span></a>
      <p class="welcome__foot">Free. No account needed.</p>
    </section>
  `;
}
