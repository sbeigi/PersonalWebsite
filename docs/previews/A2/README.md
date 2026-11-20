# A2 — Quiet Luxury homepage preview

**Status: PROPOSED. Owner browser approval is pending.**

This isolated, buildless preview follows `../../design/quiet-luxury-reference.png`. It is a design artifact, not the production application. A1 and the approved project plan remain unchanged. No A3, B1, API or backend work is included.

## Run locally

From the repository root in PowerShell:

```powershell
python -m http.server 4173 --bind 127.0.0.1 --directory docs/previews/A2
```

Open **http://127.0.0.1:4173/**. Stop the server with `Ctrl+C`. If that port is occupied, choose a free port and use the same port in the browser. There is no install or build step. Fonts, illustration and scripts are local; the preview does not call external services. Only the preview folder is served, not the resume or repository root.

## Review

- Desktop: 1440 × 900 and 1536 × 1024. Compare the narrow masthead, right-aligned hero copy, left architectural composition, horizontal about section and three featured projects with the reference.
- Mobile: 390 × 844 and 320px wide; tablet: 768px. Check menu, line breaks, gutters, project cards and absence of horizontal scrolling. On mobile the bio precedes the portrait placeholder for a natural reading order.
- Check the project summaries, about disclosure, language/content notices, collaboration notice, light/dark toggle, keyboard focus and Escape to dismiss dialogs/menu. Respect reduced-motion settings.
- The portrait is explicitly a placeholder, not a photograph. Project summaries are resume-derived editorial drafts, with no metrics, employer names, private contacts or invented work. Artwork is conceptual, not a real system diagram.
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
- Existing local Vazirmatn/Inter font assets and licenses are preserved; this preview uses Vazirmatn and system Georgia for the Latin monogram.
