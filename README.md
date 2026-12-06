# Industry Bar Website

Astro static website. The live TEST deployment is built from main. Review branches are non-deploying.

- Local development: npm ci, npm run dev.
- Build: npm run build (preview/noindex by default).
- Content check: npm run test:content.
- Validate connected public CSV feeds without writing or deploying: npm run content:validate (requires MENU_CSV_URL).
- Owner workbook setup and publishing workflow: [docs/CONTENT_MANAGEMENT.md](docs/CONTENT_MANAGEMENT.md).
- Development history: [docs/REFINEMENT_HANDOFF.md](docs/REFINEMENT_HANDOFF.md).

Do not commit private content, real exports, credentials or generated live data. Keep demo rows hidden on the site. Never deploy a review branch.
