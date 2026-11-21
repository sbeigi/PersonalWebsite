# Personal Branding & Developer Knowledge Platform — Master Execution Plan

**Owner:** Siavash MohammadBeigi  
**Status:** Product/architecture blueprint; implementation pending  
**Primary implementation assistant:** OpenAI Codex in VS Code  
**Planning rule:** This document is the approved source of truth. Do not regenerate the plan without a concrete blocker or a requested scope change.

## 1. Product Vision

Build a premium, multilingual personal-branding and developer knowledge platform for a senior .NET backend engineer, software architect, and technical leader. The product should establish professional authority, demonstrate verifiable engineering experience, attract career and consulting opportunities, publish original technical content, distribute developer resources, and grow an opt-in newsletter.

### Target audience
- Senior engineers, backend developers, architects, engineering leaders
- Technical recruiters and technology companies
- Developers searching for engineering tutorials, system-design guidance, and practical resources
- Professional collaboration and consulting prospects

### Professional positioning
- **Name:** Siavash MohammadBeigi
- **Positioning:** Senior .NET Backend Engineer | Software Architect | Technical Leader
- **Brand statement:** Designing scalable, reliable, and maintainable distributed systems
- **Content themes:** .NET/C#, software architecture, distributed systems, backend performance, databases, technical leadership

### Source fidelity and publication safety
The owner’s attached Persian resume is the primary source for career statements; older English resume is secondary. Resume details should be imported into a reviewable content draft; verify dates, metrics, organizations and naming before going live. The resume mentions work on credit scoring, banking data-inquiry services, service integrations and technical team leadership. Do not expose internal architectures, proprietary data, customer information, unpublished business details, private contact details or identifiable personal details without explicit owner approval. No invented endorsements, awards, projects, measurements, or qualifications.

## 2. Approved Tech Stack

| Layer | Choice |
|---|---|
| Public web | Next.js App Router, TypeScript (strict) |
| Styling/UI | Tailwind CSS, shadcn/ui with accessible patterns |
| API | ASP.NET Core 10, REST/OpenAPI |
| Data | PostgreSQL with EF Core |
| Architecture | Modular Monolith; explicit feature boundaries |
| Auth | ASP.NET Core Identity, secure owner-only admin, MFA |
| Content | Safe Markdown/MDX-style editorial workflow, localized entries |
| Files | S3-compatible object storage abstraction |
| Newsletter email | Replaceable provider + consent/double-opt-in |
| Deployment | Docker Compose, CI/CD, structured logging, health checks |

Do not add a message broker, Redis, microservices, or Kubernetes unless there is a demonstrated requirement. Choose the simplest maintainable and testable implementation.

## 3. Product Scope & Priorities

### MVP — Must implement
1. Three public languages: Persian `fa` (RTL), English `en` (LTR), Turkish `tr` (LTR).
2. Responsive Home page with professional identity, achievements, featured work, articles, and clear CTAs.
3. About/Career page with verified career timeline, education, teaching and technical profile.
4. Projects/Case Studies listing and detail pages with approved architecture narratives, challenges and results.
5. Blog listing/article detail, tags/categories, search, table of contents, syntax highlighting, Mermaid support, RSS, related articles.
6. Developer resource/download library with metadata, license, version, secure storage, and searchable UI.
7. Newsletter: subscribe, double opt-in, unsubscribe, consent, admin subscriber view.
8. Owner-only admin for professional profile, projects, articles, resource uploads, media, translations and SEO metadata.
9. Contact form with anti-spam and privacy safeguards; verified LinkedIn and optional GitHub external links.
10. Technical SEO, real localized content metadata, security baseline, accessibility, and performance validation.

### V1+ — After stable MVP
- LinkedIn OAuth and authorized publishing only when official API permissions exist.
- Richer traffic/content analytics and campaign management.
- Scheduled publication and improved editorial workflows.
- Optional multi-format localized CV downloads, if owner provides verified files.

### Later / experiments
- Interactive technical playgrounds and architecture demos.
- Advanced article series, subscriber topic preferences, benchmarking hub.
- Optional AI-search-specific experiments; do not depend on speculative ranking hacks.

## 4. Information Architecture

Public routes:
- `/{locale}` — Home
- `/{locale}/about` — About, bio and career
- `/{locale}/projects` — Projects index
- `/{locale}/projects/{slug}` — Case study
- `/{locale}/articles` — Technical blog
- `/{locale}/articles/{slug}` — Article detail
- `/{locale}/resources` — Resource library
- `/{locale}/resources/{slug}` — Resource detail
- `/{locale}/newsletter` — Newsletter landing / preferences
- `/{locale}/contact` — Contact / opportunities
- `/admin` — Protected administration

Do not generate artificial translated article pages: publish only available reviewed translations. Separate language-specific URLs and correct `lang`/`dir`, hreflang, canonicals, and translated metadata. Define explicit locale fallback behavior for navigation.

## 5. Design & UX Direction

Premium editorial developer aesthetic, high-information clarity, restrained decoration, dark/light support, strong typography, purposeful technical motifs, subdued accent color, excellent reading experience. Avoid generic portfolio clichés, fake terminal animations, unnecessary gradients and skill progress bars.

Principles:
- Mobile-first; clear navigation and fast content discovery.
- RTL/LTR correctness including icons, code blocks, numeric content and forms.
- Accessible contrast, focus states, keyboard navigation, reduced motion and WCAG 2.2 AA target.
- Meaningful professional trust cues only when verified.

Design-system deliverables: color/type/spacing tokens, responsive layouts, core component catalogue, content patterns, state definitions, mockups or working design previews for Home, About, Articles listing/detail, Case Study, Resources, Admin.

## 6. Editorial / Case Study Requirements

**Article:** title, excerpt, content, locale, category/tags, publication/update dates, author, SEO fields, canonical reference, optional series, related content, code and diagrams.

**Case study:** context, problem, precise role, architecture, alternatives/tradeoffs, approach, technology stack, challenges, *verified* results, diagrams, public-safe artifacts, related articles.

**Resource:** name, description, tags/category, format, file metadata, version, license/attribution, checksum if useful, update date, download action, related content.

**Content pillars:** .NET/C#, DDD/CQRS, distributed messaging, PostgreSQL/EF Core, API reliability, performance and observability, technical leadership.

**Publishing workflow:** Draft → Review → Scheduled → Published → Archived, with previews and version history where feasible. Admin is the editorial source of truth; content should be previewable before publication.

## 7. Backend Modules & Core Entities

### Modules
- Identity, Profile, Portfolio, Content, Resources, Newsletter, Contacts, Media, Social Integrations, SEO, Analytics (minimal).

### Entity groups
- `AdminUser`, `ProfessionalProfile`, `CareerExperience`, `Skill`
- `Project`, `ProjectTranslation`
- `Article`, `ArticleTranslation`, `ArticleRevision`, `Category`, `Tag`
- `MediaAsset`, `Resource`, `ResourceTranslation`, `ResourceVersion`
- `NewsletterSubscriber`, `SubscriptionConsent`, `NewsletterCampaign`
- `ContactMessage`, `SocialAccount`, `SocialPublishJob`, `SeoMetadata`, `AuditLog`

Ensure tenantless owner-focused defaults, strong relationships/indexes, soft-delete or revision strategy when appropriate, UTC timestamps, secret management, migration discipline, input validation and consistent API errors. Separate domain, application, infrastructure and web where complexity justifies it; avoid template-driven overengineering.

## 8. SEO & AI Search Visibility (Release Gate)

- Crawlable semantic HTML; Next.js rendering suitable for indexable pages.
- Unique localized page titles/descriptions, canonicals, reciprocal hreflang, sitemap.xml, robots.txt, clean status codes, redirects and internal links.
- Context-appropriate accurate JSON-LD (`Person`, `ProfilePage`, `Article`/`BlogPosting`, `BreadcrumbList`, `WebSite`, and source-code schema only if applicable).
- Strong author identity and verified `sameAs` links, visible author attribution, original code, measurable examples and useful diagrams.
- Open Graph and share previews, image alt text, accessible and performant markup.
- Google Search Console and Bing Webmaster Tools readiness.
- AI search: emphasize clear original explanations, public discoverability, structured content and accurate citations. `llms.txt` may be optional but is not a proven Google ranking factor.
- No promise of ranking, indexing or inclusion in AI-generated answers.

## 9. LinkedIn Integration

1. **MVP:** LinkedIn profile link, social sharing, Open Graph, real `sameAs` identity.
2. **Conditional:** Official OAuth and authorized posting with eligible approved API products/scopes, securely stored tokens, owner-approved posting, idempotency and retry.
3. **Optional:** Supported analytics/scheduling if permissions allow.

Never scrape LinkedIn or rely on unofficial endpoints. Missing API permission must not block the MVP.

## 10. Security, Privacy, and Quality

- Owner-only admin and server-side authZ, MFA, secure cookies/session policy, CSRF protection where relevant.
- Sanitized rich content, file extension/type/size limits, malware-scan integration seam, safe upload path and download delivery; never execute uploaded files.
- Rate limiting, abuse protection, request validation, secure configuration and secret rotation.
- Newsletter consent, unsubscribe and private subscriber storage.
- Structured logs without secrets or sensitive payloads; audit content/admin changes.
- Unit/integration/E2E tests for important flows: routing/locales, auth, publishing, newsletter, resources and security.

**Performance/accessibility release targets:** Lighthouse performance 90+, accessibility 95+, SEO 95+ on representative public pages; LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 at the 75th percentile when field data exists; WCAG 2.2 AA. Treat lab scores as diagnostics, not guarantees.

## 11. Skill Strategy

Repository: https://github.com/ElVaddy-lab/frontend-codex-skills

Use installed skills only after inspecting their actual `SKILL.md` instructions. Intended sequence:
1. `web-ui-designer` — visual direction/UX and component language.
2. `frontend-design-planner` — frontend implementation plan based on approved design.
3. `frontend-code-architecture` — structure/composition.
4. `frontend-implementation` — one implementation task at a time.
5. `frontend-qa-orchestrator`, `frontend-performance-audit`, `frontend-accessibility-audit`, `frontend-acceptance-review` — verification.

These skills are frontend-specific. Backend/API/data architecture requires explicit .NET engineering work, not assumptions that frontend skills cover them.

## 12. Ordered Delivery Backlog (One Codex Task at a Time)

### Phase A — Design First
- **A1:** Read this plan and resume, inspect available skills, produce `docs/DESIGN.md` with design system, site map and mobile/desktop page specs. **No application code.**
- **A2:** Provide a concrete, reviewable homepage design preview. Await owner visual review; avoid proceeding to full build. Current owner-requested revision: provide two distinct PROPOSED homepage concepts using `frontend-design`; record rejection reasons, quality requirements and A2 acceptance criteria in `DESIGN.md` under ?A2 revision?. Neither concept is approved; stop for explicit owner selection/review.
- **A3:** Extend approved visual system to Articles, Case Study, Resources and Admin previews.

**Gate:** Owner approves design before main implementation.

### Phase B — Frontend Foundation
- **B1:** Initialize Next.js/TypeScript/Tailwind, formatting, basic tests. Build runs.
- **B2:** Build global layout, header/footer, theme toggle and i18n foundation `fa/en/tr` including RTL/LTR. Test locale routing.
- **B3:** Implement approved homepage using **reviewable placeholder** content where approved content is unavailable. Do not invent accomplishments.
- **B4:** Implement About/Career; then Projects, Articles, Resources, Contact as separate tasks.
- **B5:** Add SEO metadata generation, schema, RSS, sitemap/hreflang infrastructure; validate each locale.

### Phase C — Backend & CMS
- **C1:** Create ASP.NET Core 10 API, PostgreSQL, EF Core migrations, Docker Compose and health checks.
- **C2:** Implement owner authentication, MFA, admin authorization and audit logging.
- **C3:** Implement Content/Portfolio/Profile localized CRUD and editorial workflow.
- **C4:** Implement secure Media/Resource uploads, versioning and download endpoints.
- **C5:** Connect public website to API with caching/SSR/revalidation strategy.

### Phase D — Growth Integrations
- **D1:** Newsletter subscription, double opt-in, unsubscribe and admin subscriber view.
- **D2:** Contact form protection and admin inbox.
- **D3:** LinkedIn Level 1 links/shares, optional official publishing only with valid access.
- **D4:** Privacy-aware analytics and SEO dashboard basics.

### Phase E — Release
- **E1:** End-to-end tests and security review.
- **E2:** Accessibility + performance + multilingual SEO audit and fixes.
- **E3:** Deployment docs, environment templates, backup/restore and operational runbook.
- **E4:** Final acceptance review against the scope and documented exclusions.

## 13. Codex Execution Contract — REQUIRED

1. **Do not re-plan the whole product.** This file is approved. Plan only the mechanics of the assigned task when genuinely required.
2. **One task ID per request.** Do not work on later phases unless instructed.
3. Read only relevant sections of this plan plus existing task files; avoid unnecessary large context.
4. Use required relevant skills, but avoid unnecessary tools and dependencies.
5. Before editing, inspect existing repository state and protect owner changes.
6. Keep the codebase runnable; execute available appropriate tests for each change.
7. Never claim passing tests that were not executed. Document blockers and omitted validations.
8. Never invent professional claims or expose confidential resume/project information.
9. Report completion concisely in **Persian**: changed files, what works, what was tested, issues/blockers, suggested next task.
10. **Do not automatically create Git commits unless explicitly requested.** Avoid unrelated modifications.

## 14. First Task Instructions (A1)

When tasked with **A1**, do exactly the following:
- Read the relevant parts of this file and available resume files under `docs/inputs/`.
- Verify `web-ui-designer` exists and read its `SKILL.md`.
- Create `docs/DESIGN.md` covering positioning, visual identity, design tokens, IA, page-by-page UX, Persian RTL + English/Turkish LTR, mobile layouts, content components, accessibility and developer-centric presentation.
- Note explicit unknowns needing owner approval.
- **Do not create frontend/backend project code, do not re-plan requirements, do not begin A2.**
- Return short Persian results and a proposed exact prompt for A2.
