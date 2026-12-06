# Motion and interaction audit

Baseline: 05aae7406ebb480654e556afbb889a69a98a7778. Target: review/comprehensive-refinement-dec2026 only. No deployment. The art direction, public copy, six carousel photos, fourteen gallery tiles, business facts, data importer and routes are preserved.

## Motion tokens
Feedback 140ms; navigation and dialog entry 200ms; one-time section reveal 380ms; interactive photo hover 420ms; carousel stack 460ms. Use standard (.4,0,.2,1) for feedback and decelerating (.2,.75,.25,1) for entry/settling. Existing 760ms carousel, 800–900ms reveals and 700–800ms decorative photo hover were disproportionate. No background drift, automatic slides, scroll hijacking or animation dependencies. Remove decorative hover zoom from noninteractive photos; interactive fine-pointer zoom limited to 2.5%. Animate transform/opacity in stack, rather than filter/shadow. Drag updates coalesced to animation frames, cancelled on interrupted gestures and preference changes. Not a measured frame-rate or Core Web Vitals claim.

## Interaction corrections
- Keep the six-card stack, buttons, card click, arrows and wrap. Add Home/End, axis lock, compatibility-click suppression, focus migration if a card becomes hidden, and combined live caption/count. Touch remains vertically scrollable. Reduced motion permits direct slide selection but no drag displacement.
- Mobile nav opens with a brief entry; closes immediately (no delayed invisible controls). Escape returns focus, outside pointer/focus dismiss, breakpoint resets lock, menu scrolls on short screens. Native anchor scrolling retains measured sticky-header offset; skip target focusable.
- Keep native dialog and original gallery tile focus restoration. Add previous/next controls inside dialog only, wrap, arrow keys, polite photo status, body scroll lock, and backdrop hit testing that does not confuse interior padding with outside clicks. Close immediately for focus/accessibility; no delayed exit. 44px controls. No changed marketing copy.
- Reveal enhancement never hides initially visible/passed content, handles dynamic reduced motion and restored pages, and remains progressive without JS. The fallback leaves content readable. No continuous scroll handler.
- Existing menu filters, event logic and visual assets untouched.

## Verification
Existing content, responsive layout and synthetic menu/event checks remain in workflow. New Chromium interaction test uses CDP touch gestures, navigation dismissal/resize, keyboard navigation, live preference changes, gallery focus/scroll lock and no-JS visibility. Actual test execution, visual signoff, hardware frame pacing and Safari/Firefox/assistive-technology validation are separate; check exact-commit CI. No deployment.
