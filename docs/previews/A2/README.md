# A2 — Quiet Luxury homepage preview

**Current status (2026-11-20): A2 visual direction APPROVED by owner with minor non-blocking polish, explicitly confirmed in the A3.1 request.** Earlier review/QA notes below are historical records; approval does not imply those checks were run.

This isolated, buildless preview follows `../../design/quiet-luxury-reference.png`. It is a design artifact, not the production application. A1 and the approved project plan remain unchanged. No A3, B1, API or backend work is included.

## Run locally

From the repository root in PowerShell:

```powershell
python -m http.server 4173 --bind 127.0.0.1 --directory docs/previews/A2
```

Open **http://127.0.0.1:4173/**. Stop the server with `Ctrl+C`. If that port is occupied, choose a free port and use the same port in the browser. There is no install or build step. Fonts, illustration and scripts are local; the preview does not call external services. Only the preview folder is served, not the resume or repository root.

## Review

- Desktop: 1440 × 900 and 1536 × 1024. Compare the narrow masthead, right-aligned hero copy, left architectural composition, horizontal about section and three featured projects with the reference.
- Mobile: 390 × 844 and 320px wide; tablet: 768px. Check menu, line breaks, gutters, project cards and absence of horizontal scrolling. On mobile the bio precedes the portrait for a natural reading order.
- Check the project summaries, about disclosure, language/content notices, collaboration notice, light/dark toggle, keyboard focus and Escape to dismiss dialogs/menu. Respect reduced-motion settings.
- The portrait uses the owner-confirmed real photograph from `src/resource/siavash-avatar-512.webp`, copied locally into the preview assets. Project summaries are resume-derived editorial drafts, with no metrics, employer names, private contacts or invented work. Artwork is conceptual, not a real system diagram.
- Articles, resources, translations and contact submission are outside this preview; their controls explain the unavailable content rather than inventing it. No data is submitted.

## Validation recorded on 2026-11-20

- `node --check docs/previews/A2/preview.js`: passed.
- Local HTTP page and linked asset checks: passed.
- Static HTML/SVG checks: passed (UTF-8, Persian/RTL root, one H1, unique IDs, local anchor and ARIA targets, local assets, well-formed illustration).
- Core light-theme text contrast calculations: recorded in `../../DESIGN.md`.
- **Browser QA incomplete:** browser connector discovery reported “The browser access host is unavailable.” The native Chrome fallback was stopped by the computer-use tool because it could not determine the current browser URL confidently enough to enforce policy. No further browser-control attempts were made. Desktop/mobile screenshots, rendered overflow checks, actual keyboard/focus behavior, hover behavior, dark-mode rendering and accessibility/performance audits are not claimed as passed.

The responsive CSS and controls are implemented; rendered acceptance remains pending. Approval of the browser preview is the next step. This document does not authorize later tasks.

## Files

- `index.html` — semantic Persian homepage and accessible dialog shell.
- `styles.css` — reference-led tokens, layout, responsive states, dark theme, focus and reduced motion.
- `preview.js` — local dialogs, theme, menu and about disclosure.
- `assets/architecture.svg` — original code-native conceptual illustration.
- `assets/siavash-avatar-512.webp` ? owner-confirmed real portrait; original preserved.
- Existing local Vazirmatn/Inter font assets and licenses are preserved; this preview uses Vazirmatn and system Georgia for the Latin monogram.

## A2-Polish update

Overall layout, palette and direction are owner-approved; final polish approval remains pending. The original, unaltered 960×1280 portrait is now used with a 640px responsive derivative, `srcset`, `sizes`, intrinsic dimensions and an upper-body crop in a 320px desktop frame. The AI-edited `about` portraits are intentionally not used, because their own source README warns of altered likeness. The preview is static HTML, so `next/image`, framework build and framework lint are not applicable without starting B1. Responsive native image markup provides the appropriate preview equivalent.

Dedicated generated hero assets: `assets/hero-glass-1536.webp` and `assets/hero-glass-768.webp`; no homepage screenshot crop is embedded. Portrait assets: `assets/siavash-original-960.webp` and `assets/siavash-original-640.webp`. Hero copy, About CTA grid, body/navigation/card typography and button states are refined. The larger portrait makes the About band taller than the reference; final relative proportions require browser review.

Browser QA attempt failed: browser host unavailable; native tab selection returned “coordinate input geometry is unavailable”; screenshot capture returned a different application than the selected Chrome window. No reliable desktop/mobile screenshots, browser-error inspection or rendered overflow measurements could be produced. Existing local preview command is unchanged; review at 1536×1024, 1440×900, 768px, 390×844 and 320px.

## Focused visual refinement

Portrait frame uses the original 960×1280 photo at full frame with `object-fit:cover`, centered at 13% desktop / 19% mobile / 21% narrow mobile to frame face and upper torso while excluding hands. (CSS percentage positions the image in the available crop; verify the result at target browser viewports.) About label/headline/body spacing and CTA placement were tightened within the existing two-column grid. The 3-card layout remains; padding, description scale, border and CTA alignment were made consistent. Footer A2/proposed/review labels were removed from the page markup; review status remains documented here.
