# Art direction and UX audit — review branch only

Baseline: 53d473cd758d33e206c68f9279090d29befef77a. Source: Chromium QA artifact 15964026158 (desktop 1440px, mobile 390px, additional homepage viewport captures). Desktop map rendered; mobile capture was blank. Sticky header appeared mid-gallery in the desktop full-page screenshot, likely capture positioning rather than evidence of a duplicated header.

## Findings and changes
- Home: 5137px desktop / 4221px mobile. Compact hero; brighter right-hand photography and solid carousel surface. Retain six interactive photos and all controls. Add the existing owner portrait to the introduction; no invented copy. Drinks availability precedes photos, with two clean frames instead of rotated layers. Pool section pairs visible photography with a readable navy text field. Gallery preview is a clean asymmetric grid. Location CTA uses a solid ochre field with a separate photo, never implying an interior photo is a building exterior.
- Menu: 2235px / 2140px. Shorter banner, availability copy before image on mobile and desktop, compact end panel. Real menu and food branches remain unchanged.
- About: 4245px / 3681px. Left-aligned title, crop adjusted toward faces, smaller portrait, constrained reading width and tighter story spacing. Six owner-history paragraphs unchanged; all source photos retained.
- Gallery: 4022px / 3424px. Remove duplicate decorative hero image (same asset remains first of 14 tiles). Replace giant hero with compact brand-color masthead; tighter mosaic, accurate responsive sizes, preserved order and lightbox.
- Visit: 2017px / 2386px. Shorter hero, readable stacked hours, visible directions fallback, smaller map frame. Keep existing lazy iframe and seven approved hours. External map rendering is not guaranteed by local QA.
- Shared: stronger legibility of navigation, visible direct directions link on mobile, 44px navigation/hero arrow targets, compact footer, existing palette and assets. No new typeface, no new artwork or unapproved swatch. The exact master brand still needs owner verification.
- CSS is separated into art-direction.css, imported after global.css; prior rules and scripts remain for existing interactions and review history.
- QA retains content and populated-state tests; adds checks for compact homepage/gallery headers, owner image, mobile directions, menu ordering and fresh top-of-page screenshot captures.

No deployment authorized. Review CI for exact commit; visual signoff requires inspecting the new screenshot artifact. Browser checks are not an accessibility certification or live map verification.
