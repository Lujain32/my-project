# 09. Welcome page

**Priority:** Should · **Requirements:** D18, D26 · **Depends on:** 01 · **Size:** S (about 1.5 h) · **Status:** Done (10 Dec 2026)

## Why

The project owner asked for a landing page: a full-screen Scholaroo logo, a short intro, and a see-through button into the app. It's also the first scene of the demo story.

## Done when

- [x] `#/` shows the large logo, one intro sentence and three short lines (Find, Write, Keep).
- [x] A see-through **Get started** button (white outline on navy) goes to `#/opportunities`.
- [x] The navigation bar is hidden on the welcome page and shown everywhere else.
- [x] Opportunities lives at `#/opportunities`, and the nav and "Page not found" link to it.
- [x] The logo image has alt text, and nothing scrolls sideways at 375px.

## Touches

- `src/screens/welcome.js`, `src/styles/welcome.css`, `public/logo-large.png` (new)
- `src/router.js`, `index.html`, `src/screens/placeholders.js`, `tests/sample.test.js`
