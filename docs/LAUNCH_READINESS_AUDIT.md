# Launch-readiness audit — review only

Baseline: e77594a, CMS workflow 47597360399 completed successfully. Environment: review/comprehensive-refinement-dec2026. Do not deploy, merge, enable indexing or edit live spreadsheets/secrets. Brand findings and remaining asset requirements in BRAND_INTEGRATION.md.

## Findings and implemented fixes
### Performance
- Previous Photo.astro used fixed 1200×800 attributes and assumed derivative filename width equaled actual pixels. Some images are cropped or constrained by height. Build-only photo-info.js reads actual JPEG/WebP headers, produces accurate intrinsic dimensions and deduplicated real-width srcsets. Keep existing source images, lazy loading, crops and high priority for the actual page hero. Remove competing high-priority request from carousel active image; the first two cards still load eagerly. No browser dependency.
- Existing public asset inventory: 5,924,843 bytes, including 3,025,734 WebP bytes, 2,527,481 JPEG bytes and 340,841 SVG bytes; total repo asset size is NOT a per-page transfer measurement. Team-bar 1920 WebP alone is 415,498 bytes. Existing artwork retained; do not recompress or modify master vectors without comparing renders.
- Added repeatable local Chromium lab report: mobile 390px at 4x CPU and 1.6 Mbps, desktop 1440px unthrottled, six documents, LCP, CLS, FCP, local resource transfer, long tasks. External Google Maps blocked in lab only; production Maps iframe unchanged. No field INP or Core Web Vitals certification. Targets (field p75): LCP ≤2.5s, INP ≤200ms, CLS ≤0.1. Do not equate local lab scores with real users.

### Accessibility
- WCAG 2.2 AA is target, not claimed conformance. Existing keyboard/touch, reduced-motion, dialog focus, skip link, heading and no-overflow regression tests retained. Added axe-core report at 320/1440, including open mobile nav and gallery dialog; reports violations, incomplete checks and reflow. Check populated content separately. Automation does not replace screen reader, text zoom, keyboard and physical-device checks.
- Correct low-contrast ochre ordinal text on almond (2.70:1) to derived dark ochre (4.71:1). Preserve authentic primary color for accents and backgrounds. Increase link hit areas where necessary, dark focus outline on ochre, focused carousel card above stack, forced-colors indicators, narrow-width header/controls/hours adjustments. Decorative generic menu photographs no longer give misleading repeated alt text; photo buttons remain labeled. Filter group explicitly named. Photo overlay contrast needs manual rendered review.

### Security
- Static Astro output has no server-side application database, login or remote image optimization endpoint. npm lock resolved Astro 5.18.2, Vite 6.4.6 at baseline. Add npm audit JSON report for resolved lockfile (before QA-only installs). Review advisory applicability, upgrade in controlled tested branch rather than npm audit fix --force. A report is not evidence of no vulnerabilities.
- Build injects per-document CSP meta before application resources, permits local JS plus hashes of emitted inline scripts, local images/fonts/styles (inline styles retained for existing drag/dynamic styles), explicitly permits Google Maps frames. Blocks object embeds, base override and form submissions. Static site has no forms except search input; no external analytics. Browser probe verifies unauthorized inline script blocked and carousel remains working. Synthetic content with script-like text must remain escaped. Preserve existing restricted CSV hosts and no credentials in owner workbook.
- Meta CSP cannot supply frame-ancestors, HSTS, X-Content-Type-Options or a report-only policy. Verify HTTPS enforcement, DNS ownership, anti-framing, header policy, caching and permissions policy with final host; do not claim Pages supports custom headers. No external services, production settings, secrets or access controls changed. Public TEST noindex is not confidentiality. Repository access/branch protection/token rotation and prior external triggers require authorized account review.

### SEO and local business
- Explicit indexing guard: production mode, configured menu URL, explicit HTTPS origin; base must be clean absolute directory. Astro config and postbuild share settings. Preview remains noindex,nofollow, but robots allows crawl so Google can see noindex; old Disallow: / could prevent noindex discovery. No preview sitemap generated. GitHub project-path robots.txt is not origin-root robots; real production must serve robots at origin root. No indexable public release authorized.
- Canonical/OG URLs derive from configured origin/base. Sitemap only indexable canonical index documents; exclude 404 and ended events; historical event route remains accessible, expired Event schema omitted. Event-specific image used for social sharing when available; fixed dimensions only for default card. Permanent BarOrPub @id, existing logo, menu URL, approved social links and owner-approved hours in OpeningHoursSpecification (16:00/14:00 to 03:00 next morning). No invented telephone, coordinates, prices, review ratings or special hours.
- Verify final domain, 301 redirects, Google Business Profile consistency, Search Console ownership, sitemap, social share validators, actual menu and holiday schedule before launch. Do not submit a preview sitemap or make unverified ranking claims.

## Evidence and gates
- npm run test:content covers real derivative metadata, URL/indexing guards, CSP hashes and postbuild sitemap behavior in temp dirs. Existing populated fixture now tests script-like content as literal text and valid JSON-LD. Local build only, synthetic URLs/data.
- Non-deploying review workflow installs axe-core for QA only; browser audit writes launch-audit/browser-audit.json; dependency audit writes launch-audit/npm-audit.json. See exact-commit Actions and artifacts. Security/metadata/integrity failures fail lab test; axe and performance measurements report for triage rather than falsely treating unknown baselines as passing. No deploy steps in review workflow.
- Current audit implementation committed; actual final QA result and findings must be checked. Do not claim Lighthouse scores, zero vulnerabilities, WCAG certification, search indexing or actual field metrics from code review.

## References
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- Core Web Vitals: https://web.dev/articles/vitals
- Google noindex: https://developers.google.com/search/docs/crawling-indexing/block-indexing
- LocalBusiness and overnight hours: https://developers.google.com/search/docs/appearance/structured-data/local-business
- Canonicals and sitemaps: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- CSP: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP
- GitHub Pages HTTPS: https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https
