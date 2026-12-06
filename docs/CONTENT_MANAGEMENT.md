# Industry Bar — owner content workflow

Review-only implementation based on 097d949. No live spreadsheet has been accessed, edited, created, shared, published or connected. No workflow was dispatched to deploy.

## Start with a blank workbook (owner or authorized maintainer)
1. Create a NEW Google spreadsheet, name it Industry Bar — Website Content.
2. Extensions > Apps Script. Copy scripts/sheet-template.gs into the new bound project. Save, reload the spreadsheet, and use Industry Bar > Initialize NEW blank workbook. It checks for exactly one empty tab and asks for confirmation. Authorize only the spreadsheet operations requested by Google. This is not a GitHub-connected script and does not publish, install triggers or make network requests.
3. The Start here, Cocktails, Food and Events tabs contain guidance, frozen headers, filters, alternating rows, column notes, checkboxes, category suggestions and restricted photo-key dropdowns. First 250 editing rows are formatted; extend formatting/validation if more are needed. No invented items or events. Optional alternatives: import the header-only templates/*.csv into a new workbook and add controls manually.
4. Populate approved content, use the published checkbox, and run the preliminary Industry Bar > Check published rows menu. It checks common mistakes locally; the Node importer is authoritative, including calendar validity, DST, limits and order.
5. Keep private working drafts, staff information, costs, passwords, tokens and unpublished confidential plans in a SEPARATE unpublished workbook. Public CSV exposes all rows, even unchecked. Use stable identifiers; changing an event slug changes its URL.

## Column contract
Cocktails: id, name, category, ingredients, description, price, image, featured, published, sort_order.
Food: id, name, category, description, price, published, sort_order.
Events: slug, title, description, start_at, end_at, published, start_local, end_local, image.
Existing CSV headers are supported, including older ISO-only event exports. Optional columns can be omitted; required headers must be present. Unknown or duplicate headers are rejected. Published cocktail rows need id/name/category; food id/name; events slug/title/description and start time. IDs must be unique within published rows, case-insensitively. Unchecked rows are skipped after validating their publication flag. A blank published flag is a draft; typo flags fail the build. Featured applies to published cocktails only; first three after sorting appear on home. sort_order accepts whole numbers 0–999999, lower first; blank goes after numbered items in original sheet order. Same numbers preserve original order. Price is display text (e.g. $12); no invented prices. Use approved photography only: the 14 asset keys in the image dropdown; blank cocktail image uses existing generic fallback, blank event image renders no image. Image keys do not upload files. New photos require maintainer approval, JPG and WebP derivatives, and allowlist update. Avoid using an unrelated picture as an exact item representation.

Event local dates: plain text YYYY-MM-DD HH:mm, 24-hour, in America/Chicago (Evansville). E.g. 2027-01-15 19:00. End after midnight uses the next date. Spring-forward nonexistent times and fall-back ambiguous times are rejected; use start_at/end_at with explicit offset for ambiguity. Example 2027-11-07T01:30:00-05:00 or -06:00 distinguishes the two 1:30 AMs. Use one local or explicit field per endpoint, not both. End must not precede start; if omitted, existing behavior treats start as expiration. Events remain ordered by start time, not menu order.

## Connect only after explicit authorization
Publish individual content tabs as CSV using File > Share > Publish to web; do not publish Start here or an entire workbook with private tabs. Check CSV exports in a signed-out browser. They are public and can lag behind edits; Google publishing and website release are separate. Copy the three URLs to repository secrets MENU_CSV_URL, FOOD_CSV_URL, EVENTS_CSV_URL (or ignored local .env). Never commit URLs, live generated files or credentials. Menu URL required for connected validation and production; food/events optional. Keep preview indexing disabled. No repo secrets have been viewed or changed in this pass.

## Release protocol (manual by default)
- Owners edit and finish the approved rows. Freeze the editing session for validation/release.
- Maintainer runs npm run content:validate in a secure local checkout using authorized .env; read-only, requires menu URL. It fetches and validates every configured feed before any write, reports tab and row errors, and prints counts only on success. This does not run Astro or deploy.
- A new manual GitHub Actions content-validation.yml workflow is non-deploying and uses existing CSV secrets. It becomes manually dispatchable when the workflow exists on the default branch; until then use local validation. Do not merge just to enable it.
- Run a local/review build and browser tests on an approved snapshot. Obtain explicit release authorization before triggering TEST or production. Revalidate at release; sheets can change between check and build. Existing TEST workflow will build again before deploying. A review branch cannot deploy via the revised Pages workflow; main is unchanged today.
- Failed validation prevents build and leaves the last successful hosted site. The importer validates all feeds before staging writes and atomically renames each JSON file; this is not a multi-file transactional database. A successful header-only menu is intentionally empty, not demo; verify counts before release. No configured menu in preview resets to canonical hidden demo, preventing stale local generated content leakage.
- If a release is wrong, correct the source sheet, validate and explicitly rebuild. Git revert alone cannot restore a changed external sheet. Keep approved release snapshots privately with the owner, not in this public repo.

## Optional automation (not installed)
scripts/google-apps-script.gs is the legacy dispatch integration, now disabled unless explicitly opted in. Keep it in a private standalone script project accessible only to the authorized maintainer, never the owner-shared bound workbook. A shared sheet editor may be able to access bound script code/properties. Use a fine-grained token restricted to this repository with Contents write only if repository dispatch is approved. ALLOW_TEST_DEPLOY=true enables manual dispatch; AUTO_TEST_DEPLOY=true additionally enables legacy debounced edit dispatch. These settings are NOT enabled by this change. Existing installed scripts are not updated automatically; check/remove old triggers before enabling any new workflow. Google triggers do not necessarily fire on programmatic edits; dispatch accepted is not deployment success. Monitor Actions for exact run result. Prefer manual release until operational signoff.

## Future extensions — intentionally not enabled
- Weekly hours: currently owner-approved site.json shared by Visit and Footer. Do not let accidental sheet edits replace it; consider a seven-day schema with closed-day handling and explicit owner approval later.
- Holiday exceptions: proposed date, opening time, closing time, closed flag and optional public note, Central time; reconcile with Google Business Profile before publishing.
- Announcements: proposed optional short message, start/end and published flag; only introduce a conditional UI after approval.
- Image upload: separate private intake and reviewed asset optimization; no arbitrary URLs, no sheet-hosted images.
- Beer menu: not a separate current content model; require owner-provided list and explicit UI approval before adding one.

## Validation and limits
CSV importer accepts HTTPS docs.google.com spreadsheet URLs with bounded Google-hosted redirects, max 2 MiB and 5000 data rows per feed, 20-second request timeout. Reject malformed CSV, invalid flags, duplicate keys, invalid image slugs, invalid dates and oversized fields. Frontend escapes text; do not put HTML or formulas intended as code in content. Preview is noindex, not access control. The owner setup script and public CSV publishing require real Google authorization and have not been executed. No claim of live connectivity. Automated tests use only synthetic CSV and exercise the actual importer before building isolated browser fixtures.

Reference: Google Apps Script DataValidationBuilder https://developers.google.com/apps-script/reference/spreadsheet/data-validation-builder ; Google publish-to-web help https://support.google.com/docs/answer/183965 ; GitHub manual workflow runs https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow .
