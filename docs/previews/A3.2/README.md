# A3.2 — Resource library and content administration

Status: **In review, awaiting owner approval.** A3.1 provisionally accepted, with typography/content-width polish deferred to frontend QA.

From the repository root:

```powershell
python -m http.server 4192 --bind 127.0.0.1 --directory docs/previews
```

- Resource listing: http://127.0.0.1:4192/A3.2/resources.html
- Resource detail: http://127.0.0.1:4192/A3.2/resource.html?locale=fa&slug=module-boundary-checklist
- Unavailable resource: http://127.0.0.1:4192/A3.2/resource.html?locale=en&slug=missing
- Admin dashboard: http://127.0.0.1:4192/A3.2/admin.html
- Article list/editor: http://127.0.0.1:4192/A3.2/admin.html#article / http://127.0.0.1:4192/A3.2/admin.html#edit/a1
- Projects, resources, pages, media: `#project`, `#resource`, `#page`, `#media` on admin URL.

A2/A3.1 styles, assets and navigation conventions are reused. The public detail template looks up typed mock data by locale and localized slug; missing items/languages show an unavailable state. Three resource examples are drafts; no files or licenses have been approved, so downloads are disabled. Admin provides in-memory examples for dashboard, search/filter, create/edit/delete, individual translation fields, local preview, sample publishing/archive, page content, project details, resource file/metadata, media selection and SEO. Browser refresh clears changes; upload/publish never reaches a server. Draft/review/scheduled/published/archived are visible state options. Sample publication does not implement permissions, persistence, validation, workflow guarantees or cache invalidation.

## Preliminary content contract and implementation requirements

`contracts.ts` defines stable content IDs, translation IDs and locale relationships, per-locale slug/status/timestamps/SEO, blocks, articles, case studies, resources, page content and media. `data.js` contains checked JSDoc-typed resource fixtures, separate from shared public rendering logic. `initialItems` is simplified admin-only mock state. Models are design contracts, not database or API schemas. Article/project previews from A3.1 remain existing approved design artifacts, not evidence that they already consume these contracts.

Production requirements: administrator manages articles, projects, resources, home/about sections, media and SEO without code changes. Support independently reviewed `fa`, `en`, `tr` translations with stable content IDs, per-locale slugs, publication states, timestamps and preview before publishing. Only published reviewed translations receive indexable URLs such as `/{locale}/resources/{slug}`; enforce slug uniqueness per locale and content route, correct canonical/hreflang and redirects on slug changes. This buildless preview uses query parameters for local routing and `noindex`; it does not implement production route or SEO infrastructure. Publishing, unpublishing, archiving, slug/SEO/media changes must invalidate or revalidate relevant public pages, listings and metadata after durable successful writes, including old and new paths on slug changes. Cache failure/retry and atomicity are future implementation responsibilities. Media is centrally managed; drafts and unpublished assets must not leak. No hardcoded production content or fabricated translation fallback. Auth, secure uploads, storage, preview protection and audit belong to the approved later phases.

## Validation

- Chrome desktop/tablet/mobile (1440, 1024, 768, 390, 320): five views, no page-level horizontal overflow, missing H1, runtime or HTTP errors; screenshots in `evidence/`.
- Tested search/category/empty, dynamic resource and unavailable state, editor creation/edit/preview, locale retention, sample publish/archive/delete, resource/media file selection and mobile nav.
- axe-core automated WCAG 2 A/AA and 2.1 A/AA checks on listing, detail, dashboard and editor at 1440/390: zero detected violations. This is not a full accessibility audit; no screen-reader or cross-browser testing was performed.
- `node --check` for JS and TypeScript `tsc --noEmit --strict --target es2020 --module esnext --allowJs --checkJs` for contracts and fixture passed. Framework build/lint unavailable: repository has no app or package configuration.

No backend, CMS, production deployment, A3.2 approval, or Phase B work. Review the visual direction and content workflow with the owner.
