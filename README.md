# Scholarship & Training Opportunity Finder (Scholaroo)

A web platform for IT and AI students/graduates to find funded scholarships and internships abroad, with an AI motivation letter assistant and personal document storage.

**Live site:** https://scholaroo.netlify.app

## Status

Demo-ready (week 8). Welcome page, Opportunities with filters and search, the Letter Assistant, and My Space with backup all work. No account is needed.

## Run it

```
npm ci
npm test            # 46 tests
npm run check-data  # checks data/opportunities.json
netlify dev         # site and letter function on http://localhost:8888
```

The letter function needs `GEMINI_API_KEY` in `.env` (never committed).

**Hosting outside Netlify** (D25): `npm ci && npm run build`, then `GEMINI_API_KEY=... PORT=3000 npm start`.

## Docs

See [`/docs`](./docs). Start with [`brief.md`](./docs/brief.md), then [`design.md`](./docs/design.md), [`decisions.md`](./docs/decisions.md) and the [tickets](./docs/tickets/README.md).

## Context

Built during the IEEE WIE JS Mentorship 2026, AI & Programming track.
