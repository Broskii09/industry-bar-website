# Brand integration status

Source: previously supplied Package.ai, Illustrator 28.6, modified 2024-09-04, two artboards. Reviewed as a historical brand reference, not a newly approved replacement logo package. The current review branch is the website source of truth. Do not publish the master artwork or extracted fonts.

## Verified palette
- Oxford Blue #0B172E (printed web spec)
- Ochre #CF7629 (actual vector fill from color swatch: RGB conversion 0.81181049 / 0.46443886 / 0.15895323, rounded to 8-bit RGB). Printed ochre hex erroneously repeats navy.
- Almond #F2E5D7 (printed web spec)
- Blue (NCS) #2E86AB (printed web spec)
- Flax #FFEE93 (printed web spec)

The converted PDF vector fills for other swatches differ slightly (#0A162E, #EDE3D7, #2B87AC, #FCF093); retain established printed web values pending any explicit color profile change. Accessible derived text color #A34C18 is not a new primary brand swatch. Navy on ochre is 5.34:1; ochre on almond is only 2.70:1; derived dark ochre on almond 4.71:1, on paper 5.37:1. Keep bright ochre for accents and navy text on ochre backgrounds. Calculations use WCAG sRGB relative luminance, not a full page contrast audit.

## Typography
Brand guide explicitly lists BuenaParkJF (heading), Etna Regular (subheading), Etna Light (body). PDF includes embedded subsets, not licensed webfont deliverables. Keep current fallback stacks until authorized WOFF2 files and licenses covering self-hosted web use, website domain, and public repository distribution are supplied. Do not extract fonts or commit desktop font files. License may require a private asset pipeline instead of public Git. Check actual glyph coverage, optical size, weight, kerning, line length and 320px/zoom layouts before activating.

## Logo family
Current public/brand SVGs are existing exports. Wordmark and mascot are outlined, no live text, inspected for external URL/script references. Preserve owner artwork; no redraw, recolor or automatic replacement from older AI/EPS files. Wordmark current path fills #141A28/#141B29 differ from the printed navy; do not recolor complex artwork without approved source export. Existing favicon and social card remain. Final asset drop: approved SVG wordmark, stacked lockup, mascot light/dark variants, transparent background, tightly cropped viewBox, outlined paths, no embedded fonts/external references, sRGB, no private metadata. Provide source artboards separately from deployable exports. Test actual SVG render, favicon and social previews after replacement.

Final status: palette confirmed, licensed typography and finalized logo variants pending. No fonts or new logo bytes published in this pass.
