# Industry Bar Website

Astro 7 static website. Use Node.js 24 (see .node-version). The live TEST deployment is built from main. Review branches are non-deploying.

- Local development: npm ci, npm run dev.
- Build: npm run build (preview/noindex by default).
- Content check: npm run test:content.
- Validate connected public CSV feeds without writing or deploying: npm run content:validate (requires local MENU_CSV_URL; GitHub Actions uses repository secret INDUSTRYBAR_COCKTAIL_MENU).
- Owner workbook setup and publishing workflow: [docs/CONTENT_MANAGEMENT.md](docs/CONTENT_MANAGEMENT.md).
- Development history: [docs/REFINEMENT_HANDOFF.md](docs/REFINEMENT_HANDOFF.md).

Do not commit private content, real exports, credentials or generated live data. Keep demo rows hidden on the site. Never deploy a review branch.

- Private local review: after npm ci, run `node scripts/private-menu-review.mjs <local-cocktails.csv> --include-drafts`. See [docs/PRIVATE_MENU_REVIEW.md](docs/PRIVATE_MENU_REVIEW.md). Never commit review CSV or upload .private-review output.

- Controlled CMS release review: [docs/CMS_RELEASE_AUTOMATION.md](docs/CMS_RELEASE_AUTOMATION.md) (not activated).
