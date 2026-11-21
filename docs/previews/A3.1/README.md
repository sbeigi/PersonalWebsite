# A3.1 — Articles & Case Study previews

**In review; awaiting owner approval.** A2 visual direction is approved with minor non-blocking polish (2026-11-20). A1 remains approved. A3.2 and Phase B have not started.

## Local preview

From the repository root:

```powershell
python -m http.server 4181 --bind 127.0.0.1 --directory docs/previews
```

- Listing: http://127.0.0.1:4181/A3.1/articles.html
- Article: http://127.0.0.1:4181/A3.1/article.html
- Case study: http://127.0.0.1:4181/A3.1/case-study.html
- Homepage reference: http://127.0.0.1:4181/A2/index.html

Serve the parent `previews` folder: these pages reuse A2 CSS, fonts and portrait. Use another free port if necessary. No installation, build, CMS or backend is required. No external requests or submissions. The existing A2 working-tree CSS edit was preserved; A3.1 does not edit homepage source.

## Review

Listing: editorial featured composition, search with Persian/Arabic letter normalization, topic and reading-time filters, load more, empty/reset and expandable draft abstracts. Five drafts are provided; only the featured article has a complete detail preview. Dates and reading times are explicitly samples.

Article: 18px Persian text (17px at 320px), max 720px reading column, desktop sticky/mobile collapsible contents, quotations, lists, conceptual diagram with prose equivalent, 15px LTR code with local scrolling/copy feedback, author and related drafts.

Case study: overview, problem, supported role themes, illustrative architecture, candidate tradeoffs, technology verification status, results boundary, related article and contact CTA. Career themes come only from approved plan/existing A2 material. No invented metrics, names, private topology or new achievements. Actual project role/stack/outcomes require public-content review. Contact opens an availability notice because no public channel is verified.

All pages preserve A2 branding, navigation/footer, font, palette, buttons and gutters. Logical CSS supports future direction changes; no English/Turkish translations are supplied. A2's article/resource notices remain unchanged.

## Validation — 2026-11-20

- `node --check docs/previews/A3.1/preview.js`: passed.
- Headless installed Chrome using temporary Playwright tooling outside the repository: all three pages at 1440/768/390/320px; RTL, one H1, no page overflow, fonts/images, text size and LTR code checked. Final run has no runtime or failed asset requests.
- Checked search normalization, topic, sort, load more/focus, empty/reset, abstract disclosure, mobile menu/Escape, theme, modal/Escape, TOC anchor, code-copy feedback, LTR layout smoke and reduced motion.
- Desktop/mobile screenshots visually inspected; evidence and machine results in `evidence/`.
- Static UTF-8, IDs, anchors/assets and `git diff --check` passed.
- Framework build/lint/typecheck do not apply: no package.json or framework exists. No framework was initialized. Full WCAG, screen-reader, cross-browser and performance audits are not claimed.

Remaining review: visual composition, mobile reading rhythm, draft Persian copy and case-study publication boundaries. Stop for owner approval.

## A3.1-R — 2026-11-21

Refined shared editorial layout, reading typography, 800px article column, adaptive TOC, compact listing and 1040px structured case study. Case-specific implementation/lessons remain explicitly pending verification. QA: Chrome 1440/1024/768/390, RTL and locally scrolling LTR code, no page overflow, interaction checks and desktop/mobile screenshots passed. Evidence: `evidence/A3.1-R/qa-results.json` and PNGs. Build/lint unavailable in this static preview. Await owner approval.
