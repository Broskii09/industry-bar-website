# Business hours intelligence — review-only candidate

## Behavior
Owner-confirmed regular hours remain unchanged: Mon–Thu 4 PM–3 AM next morning; Fri–Sun 2 PM–3 AM next morning. Home and Visit show scheduled open/closed and next transition in Evansville (America/Chicago) Central time, independent of visitor timezone. Browser recomputes on page load, every 30 seconds, page restore and visibility return. No external API; user device clock must be accurate. Text distinguishes schedule from verified physical opening, holiday hours may vary. Without JavaScript the existing posted schedule remains, plus static notices from build date. No fabricated holiday closures.

The optional Hours tab controls **service dates** (the calendar date on which service begins). A closed date prevents service beginning on that date; previous day's overnight closing still applies. To close for an entire calendar holiday, adjust the preceding day's closing too. A custom period with closing earlier than opening runs into the next day. Equal opening/closing prohibited. Adjacent/overlapping periods merge. Ambiguous/nonexistent daylight-saving transition boundary times are rejected; regular 3 AM close remains valid. Published exceptions for the next 30 days show on Visit; drafts never enter build output. Dates accepted 2000–2099.

## Sheet schema
Exact tab name Hours, columns: date,status,open,close,note,published.
Plain text date YYYY-MM-DD and 24-hour HH:mm times (format A,C,D as text to avoid locale conversions). status dropdown closed/custom; published checkbox default FALSE. Closed requires blank times; custom requires both. One published row per date. Note optional public-safe <=160 chars. No default published holiday rows. See hours-sheet-template.csv.

## Safe coordinated activation (NOT performed on review branch)
1. Pass review QA and approve promotion of hours code to TEST with no HOURS_CSV_URL configured. Legacy three-kind snapshots remain valid and existing worker works unchanged; no live hours override yet.
2. With no active release (status not QUEUED/DISPATCHING/RUNNING/UNKNOWN), run ibStopWorkerTrigger in private worker and disable ENABLE_TEST_RELEASES temporarily. Don't delete properties/previous success record.
3. Update cms-release-contract.gs and cms-sheet-adapter.gs in BOTH installed Apps Script projects to matching candidate files. Update cms-private-worker.gs in private project for generic success wording. Existing owner menu unchanged, token stays private; never reinstall trigger until step 5.
4. Add Hours tab with exact schema and no published rows. Publish ONLY Hours tab as CSV and add HOURS_CSV_URL GitHub repository secret. Existing three-kind snapshot intentionally rejected when this feed is configured; four-kind snapshot intentionally rejected if feed missing. This fails closed during migration. Do not publish entire workbook or include private drafts in public CSV.
5. Submit validate request; manually run ibProcessRequest, then run again after validation completes. Verify SUCCESS and exact four-kind snapshot counts, no deployment. Install trigger once and reenable TEST publishing only after successful validation. The old three-kind IB_LAST_SUCCESSFUL_PUBLISH_V1 is compatible but cannot suppress first four-kind release. Publish baseline, then owner-approved exception; verify hosted data and browser behavior. No new token permissions needed.
6. Rollback: pause worker, remove Hours feed secret, rename Hours tab to an unpublished archival name, restore old script versions if necessary; no source code or menu content removal. Revalidate legacy snapshot before resuming.

## Tests
Node Central/DST/overnight/overlap boundary checks, strict CSV schema, optional feed/fingerprint parity and backward compatibility. Browser fixture simulates clock changes from a different timezone and tests actual Home/Visit status updates and draft exclusion. Existing CMS, menu, events, seasonal, accessibility, navigation and gallery checks retained. Pages verification checks exact weekly/exception JSON in built/hosted Home and Visit in addition to existing cocktail verifier. Actual holiday publishing remains pending owner data and coordinated activation.

## Layout regression resolution
Initial hours QA run 47730204513 passed content/holiday fixture tests, but the tablet homepage hero exceeded its compact height budget. Moved the status to a dedicated compact strip immediately below the hero (existing hero, links, address and carousel unchanged); rerun all original layout checks without relaxing the threshold.
