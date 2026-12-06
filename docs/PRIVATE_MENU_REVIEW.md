# Private populated menu review

Actual owner content must not be committed to this public repository or uploaded to public Actions artifacts. Use a separately supplied local CSV snapshot with the existing Cocktails headers. The live draft workbook and all publication flags remain unchanged.

## Local setup
Use Node.js 24 and check out review/comprehensive-refinement-dec2026. Run npm ci. Place the CSV outside Git or inside ignored .private-review/. Run:
    
    node scripts/private-menu-review.mjs /path/to/cocktails.csv --include-drafts

On Windows use quotes around paths with spaces. The explicit --include-drafts flag allows the local-only view of unpublished entries without changing the CSV. Omit it to render only approved rows. Dates still apply and no featured flags are invented. No network fetch of menu data. Food and events are intentionally empty in this local review. The script refuses CI; builds from an isolated copy in ignored .private-review/run-* with normal preview/noindex and CSP; never copies .env, never invokes npm prebuild, never touches main, never deploys. A Node 24 installation and npm ci are required. Open http://127.0.0.1:4323/menu/ while the process runs; stop with Ctrl+C. Use --build-only if you only need files. Delete ignored .private-review/run-* when finished; output contains draft content. Do not upload or share it publicly. Noindex is not access control.

## Scope and limitations
The local review path is implemented for the actual Astro build. Its preparer is covered by synthetic unit tests; until run with the private CSV on an environment with installed dependencies, no claim of a rendered private review. Existing CI continues using synthetic test rows only. Date and featured flags in the workbook are unchanged. Production and existing hosted TEST untouched.

## Menu presentation
The review now groups drinks by category in first-appearance order, retains item order within each category, and hides empty collections after filters or availability changes. Price columns remain distinct from ingredients. Accent-insensitive search supports names such as Rosé. When no featured cocktails are selected or available, the homepage retains general bar photography without implying a pictured drink corresponds to a named item. Synthetic CI captures contain invented QA labels only. Actual data stays local.
