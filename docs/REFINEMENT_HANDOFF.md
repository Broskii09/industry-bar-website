# Industry Bar — comprehensive refinement review

Base: ac99dbe0ba9775effe5df4541a5cb264993ea9ff (immersive subpages).
Target: review/comprehensive-refinement-dec2026. Main remains the deployed TEST branch; do not push or merge to main without owner approval.

## Changes
- Tighten homepage and footer spacing; balance About story and mobile gallery final row; shorten Visit hero and improve photographic text contrast.
- Preserve embedded map, add always-visible directions link before it.
- Reveal keyboard-focused sections; restore navigation and gallery focus.
- Offer existing 1920px WebP derivatives for the five available photos.
- Extend browser tests to 360px and add isolated synthetic populated content tests.
- Preserve owner hours, story, logo assets, carousel, food/events, menu states, social links and static architecture.

## Validation
Review workflow: content tests, Astro build, Chromium and synthetic fixtures. No Pages deployment step. Verify exact-commit workflow status; this document does not claim tests passed. Synthetic fixtures are temporary and are not business content.

## Remaining
Fresh screenshot approval, hosted Google Maps rendering, actual Sheets integration, finalized master artwork and typography, production hosting and authorization. Do not restore older branches over the current code.

## Editorial continuation
See [COPY_AND_LAYOUT_AUDIT.md](COPY_AND_LAYOUT_AUDIT.md) for the subsequent copy and layout changes. The active review branch remains non-deploying. The old standalone preview is not the current Astro site.

## Visual continuation
See [ART_DIRECTION_AUDIT.md](ART_DIRECTION_AUDIT.md) for the screenshot-based art direction and UX audit following the copy overhaul. Existing revised public copy is preserved. Review branch only; no deployment.

## Motion continuation
See [MOTION_INTERACTION_AUDIT.md](MOTION_INTERACTION_AUDIT.md) for timing tokens, gesture and focus corrections, and the non-deploying interaction QA. Preserve approved copy and resting layouts.

## Content management continuation
See [CONTENT_MANAGEMENT.md](CONTENT_MANAGEMENT.md) for the owner workbook, CSV validation, manual release workflow and safeguards. No live sheet, token or production changes authorized.

## Launch-readiness continuation
See [BRAND_INTEGRATION.md](BRAND_INTEGRATION.md) and [LAUNCH_READINESS_AUDIT.md](LAUNCH_READINESS_AUDIT.md). Actual master swatch and fonts identified; final licensed fonts and approved exports remain external dependencies. No deployment.

## Measured remediation
Baseline 244bb69 launch audit failed 404 canonical and reported 320px carousel target-size findings and five dependency vulnerability entries. See LAUNCH_READINESS_AUDIT.md. Review branch fixes and isolated Astro 7 security migration candidate; do not promote candidate or deploy until exact-commit QA is reviewed.

## Confirmed business content
See CONTENT_MANAGEMENT.md for 2026-12-06 confirmed details. Free street parking, all three official social profiles, no official telephone, no additional menu or events supplied; no production domain/host selected. Blank cocktail images now render text-only. Current workbook remains draft. Previous seasonal scheduling QA 47601844052 passed; Astro 7 migration candidate 47601086965 passed but its dependency manifests have not been promoted. Continue on the existing review branch only.

## Security promotion and private review
94c52a1 business-content QA 47700031321 completed successfully. Promoted exact tested Astro 7 manifests from candidate 47601086965 and aligned CI to Node 24. See LAUNCH_READINESS_AUDIT.md. Private local menu review helper and docs added; actual draft CSV remains outside public repo. Do not deploy or publish the sheet. Latest integrated QA must pass before release. Local runner execution with real rows requires installed dependencies; container registry DNS unavailable.

## Populated menu design
Astro 7 promotion bc44cda passed full workflow 47700797479. Refined menu category collections and prices; retained scheduling and image selection, search now handles diacritics. Home shows general photography if no currently available featured item. Synthetic 9-item browser fixture checks category visibility, price separation, responsive layout and axe at 320/390/768/1440. Actual private workbook content is not committed or published. No deployment.

## Cocktail feed connection
The configured GitHub repository secret is INDUSTRYBAR_COCKTAIL_MENU. Both Pages deployment and read-only content validation map it to internal MENU_CSV_URL. Local .env and importer schema unchanged. Missing-secret safeguards and unique Pages artifact names retained. TEST-only publication authorized; verify actual feed, built HTML and hosted menu through the deployment workflow. No workbook changes or production launch.

## Controlled content release candidate
Baseline e9c0741 deployed; hosted verification 47710749093 and review QA 47710744423 successful. Added explicit request, private worker, snapshot checks and status feedback. Review branch only; see CMS_RELEASE_AUTOMATION.md. Do not activate or promote until tested and separately authorized.

## Customer UX review
Controlled CMS run 47728246477 completed successfully and workbook status SUCCESS confirmed. Added review-only exact-deployed-artifact audit and narrow menu browsing improvements (compact connected mobile header and toolbar, readable filters, one-action reset and focus). Existing release unchanged; see POPULATED_UX_REVIEW.md.
