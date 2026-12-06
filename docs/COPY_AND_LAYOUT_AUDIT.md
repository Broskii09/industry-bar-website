# Industry Bar — editorial pass

Base: 3bc8c7eedabad0925cfce00b7bca0f85d8f3ad9a (previous refinement passed all CI).
Target: review/comprehensive-refinement-dec2026; never deploy from this branch.

## Findings and changes
- Homepage: repetitive location preamble and two-part slogan hierarchy replaced with business name, first-floor location, actual owners' introduction and story link. Drinks section uses one menu destination and honest unavailable state; games section states actual amenities once; photo labels and location CTA simplified. Decorative captions and carousel stamp removed (interactive carousel preserved).
- Menu: one page title; honest status or populated list; no fake marketing lines or section numbers. Clear search, empty state and food headings. Retain photo panel with a practical Visit link.
- About: remove repeated mission statements and retain facts from owner-supplied material. No fabricated quotes. Preserve all photos, portrait and gallery link. Six short story paragraphs retained.
- Gallery: direct page heading, photo count and descriptive photo labels. Keep all 14 tiles, order, responsive layout and lightbox. Simplify Visit CTA.
- Visit: direct heading, hours/address and map. Keep all seven owner-directed hours and Facebook link; conditional parking information rather than advertising an unfinished field. Map and independent direction link remain. No live map verification implied.
- Header/footer: navigation remains; header Directions now opens the same Maps URL used by Visit (separate action from Visit navigation). Footer now supplies grouped hours computed from site.json, address and practical links instead of a giant repeated farewell slogan. Keep mascot.
- Shared: clear metadata, navigation/assistive labels, carousel descriptions, event status and 404; remove ornate headline pattern; adjust section sizes and responsive hierarchy to shorter copy.
- Historical dependency-free preview/ and old screenshots are not authoritative and are not served by the Astro deployment. Mark preview accordingly; do not regenerate from obsolete script.

## Review notes
Business facts, assets, page routes, owner copy facts, current hours, source data and content-import logic remain. No deployment; exact-commit CI must pass before approval. Real menu/event text remains owner-managed and cannot be editorially verified until provided. First-person business voice is proposed site copy, not a direct quotation from owners.
