# Personal Branding & Developer Knowledge Platform — Master Execution Plan

**Owner:** Siavash MohammadBeigi  
**Status:** Approved blueprint with autonomous local implementation authorized; public deployment and publication still require owner approval  
**Primary implementation assistant:** OpenAI Codex in VS Code  
**Planning rule:** This document is the approved source of truth, as amended in section 15. Do not regenerate it. For continued implementation follow `AUTONOMOUS_EXECUTION.md`. Historical instructions overridden by section 15 are retained only for context.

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
| Auth | ASP.NET Core Identity: reader accounts plus strictly role/policy-protected owner administration with mandatory admin MFA |
| Content | API-driven CMS for every public content type; safe Markdown/structured blocks, locale-specific entries and editorial workflow |
| Files | S3-compatible object storage abstraction |
| Transactional email/SMS | Replaceable email provider and optional verified-number SMS provider; durable async delivery; SMS may be disabled if unconfigured |
| Newsletter email | Replaceable provider + explicit consent/double-opt-in |
| Abuse controls | Cloudflare Turnstile as preferred CAPTCHA, server-side verification plus rate limits and moderation; provider-swappable |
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
11. Reader identity: registration with display name, unique username, email and password; email verification, login, profile, secure email password recovery, logout and account management. Optional verified phone/SMS recovery when configured.
12. Authenticated article and case-study discussions with reply threads, mandatory CAPTCHA for every public submission, pre-publication moderation and secure admin moderation. Public reading needs no account.
13. Account/security and reply notifications, notification preferences and separate opt-in newsletter subscriptions.
14. Admin-managed dynamic content for Home/About, Projects, Articles, Resources, media, SEO and available translations; no production copy embedded in page components.

### V1+ — After stable MVP
- LinkedIn OAuth and authorized publishing only when official API permissions exist.
- Richer traffic/content analytics and campaign management.
- Scheduled publication and improved editorial workflows.
- Optional multi-format localized CV downloads, if owner provides verified files.
- Google OAuth sign-in, optional in-app notifications and SMS recovery if supported, configured and tested (basic email login and notifications remain MVP).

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
- `/{locale}/register`, `/{locale}/login`, `/{locale}/forgot-password`, `/{locale}/reset-password` — Reader identity flows
- `/{locale}/account`, `/{locale}/account/notifications` — Protected reader profile and preferences
- `/admin` — Protected administration, including `comments` moderation

Do not generate artificial translated article pages: publish only available reviewed translations. Separate language-specific URLs and correct `lang`/`dir`, hreflang, canonicals, and translated metadata. Define explicit locale fallback behavior for navigation.

## 5. Design & UX Direction

**Approved A2 visual direction: Quiet Luxury** — warm ivory/paper canvas (`#F8F4EE` / `#FCF9F4`), deep ink (`#182324`), muted teal (`#164E4B`), restrained gold (`#896637`), warm borders (`#DFD5C8`), strong Persian typography and an editorial layout. Public pages retain restrained decoration, purposeful .NET imagery and readable content; admin emphasizes functional density. `DESIGN.md` section “Current design authority” supersedes the earlier blue/gray A1 proposals and rejected A2 concepts. Dark/light support and the WCAG target remain. Avoid generic portfolio clichés, fake terminal animations, unnecessary gradients and skill progress bars.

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

**Publishing workflow (MVP):** Draft → Review → Published → Archived, with previews, revision history where feasible and verified per-locale publication. Scheduled publication is V1+ unless already safely implemented. Admin is the editorial source of truth; content should be previewable before publication. Public content updates must invalidate affected route/list/metadata cache without rebuilding the application.

## 7. Backend Modules & Core Entities

### Modules
- Identity (reader and owner roles), Profile, Portfolio, Content, Resources, Discussions/Moderation, CAPTCHA/AbuseProtection, Notifications, Newsletter, Contacts, Media, Social Integrations, SEO, Analytics (minimal).

### Entity groups
- `ApplicationUser`, `UserProfile`, `VerifiedContact`, `UserSession` (as applicable), owner/admin roles and permissions, `ProfessionalProfile`, `CareerExperience`, `Skill`
- `Project`, `ProjectTranslation`
- `Article`, `ArticleTranslation`, `ArticleRevision`, `Category`, `Tag`
- `MediaAsset`, `Resource`, `ResourceTranslation`, `ResourceVersion`
- `NewsletterSubscriber`, `SubscriptionConsent`, `NewsletterCampaign`
- `Comment`, `CommentTarget`, `CommentModerationRecord`, optional `CommentReport`; `Notification`, `NotificationPreference`, `DeliveryAttempt`/outbox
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

- Reader registration/login and strictly role/policy-protected owner-only admin; mandatory admin MFA, secure cookie/session policy and CSRF protection for cookie-authenticated writes. Do not store long-lived auth tokens in localStorage.
- Sanitized rich content, file extension/type/size limits, malware-scan integration seam, safe upload path and download delivery; never execute uploaded files.
- Mandatory **server-verified CAPTCHA for every public article/project comment or reply** including authenticated readers: preferred Cloudflare Turnstile; provider abstraction, single-use/expiry validation, fail closed in production. Also enforce login/recovery/comment rate limits, input/payload limits, XSS-safe rendering, spam screening, and moderation-before-publication. CAPTCHA alone is not DDoS mitigation; apply reverse-proxy/edge protections where possible.
- Rate limiting, abuse protection, request validation, secure configuration and secret rotation. Password recovery must use verified email by default, and optional SMS only with a previously verified number and configured provider; prevent account enumeration.
- Notifications distinguish transactional/security/replies from opt-in marketing/newsletter. Provide preferences, consent, unsubscribe and asynchronous delivery/retry; do not expose reader emails or phone numbers.
- Newsletter consent, unsubscribe and private subscriber storage.
- Structured logs without secrets or sensitive payloads; audit content/admin changes.
- Unit/integration/E2E tests for important flows: routing/locales, reader/admin auth and authorization, content CRUD and dynamic publishing/revalidation, comments/CAPTCHA/moderation, notifications, newsletter, resources and security.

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

## 12. Ordered Delivery Backlog (Task-sized implementation; continuous execution authorized in section 15)

### Phase A — Design First
- **A1:** Read this plan and resume, inspect available skills, produce `docs/DESIGN.md` with design system, site map and mobile/desktop page specs. **No application code.**
- **A2 (historical — completed):** Quiet Luxury homepage preview. The earlier A/B concepts were rejected. Current reference-led A2 visual direction was subsequently approved; preserve it and do not regenerate concepts.
- **A3:** Extend approved visual system to Articles, Case Study, Resources and Admin previews. A3.1 provisionally accepted, A3.2 approved in the supplied tracker. **A3.3:** finish reader identity, discussions/CAPTCHA, notification and moderation UX/contracts as already in progress; reconcile live repo status before assuming anything is complete.

**Gate (updated):** Owner approved the A2 visual direction and authorized autonomous completion in this conversation. Preserve accepted designs; finish/verify A3.3 and carry non-blocking visual polish into implementation QA. Do not pause for a fresh owner prompt at every development task; external publishing, paid actions, secrets and irreversible changes still require owner approval.

### Phase B — Frontend Foundation
- **B1:** Initialize Next.js/TypeScript/Tailwind, formatting, basic tests. Build runs.
- **B2:** Build global layout, header/footer, theme toggle and i18n foundation `fa/en/tr` including RTL/LTR. Test locale routing.
- **B3:** Implement approved homepage using **reviewable placeholder** content where approved content is unavailable. Do not invent accomplishments.
- **B4:** Implement About/Career, Projects, Articles, Resources, Contact and resource/article/project details as sequential independently testable tasks. Implement only generic templates and typed mock-provider data at this stage.
- **B5:** Add SEO metadata generation, schema, RSS, sitemap/hreflang infrastructure; validate each locale.
- **B6:** Implement reader registration/login/recovery/profile/notification-preferences UI with typed API integration seam.
- **B7:** Implement article/project discussions UX and admin dashboard/editor/moderation shell, preserving the A3 references; mock adapters must be replaceable and clearly non-production.

### Phase C — Backend & CMS
- **C1:** Create ASP.NET Core 10 API, PostgreSQL, EF Core migrations, Docker Compose and health checks.
- **C2:** Implement ASP.NET Core Identity reader registration, verification, login, recovery and account APIs plus distinct owner/admin authorization, mandatory admin MFA, safe sessions and audit logging.
- **C3:** Implement Content/Portfolio/Profile/Home/About localized CRUD, editor, previews, per-locale publication and revision workflow with strict admin authorization. No hardcoded production content.
- **C4:** Implement secure Media/Resource uploads, versioning and download endpoints.
- **C5:** Connect public website and admin editor to API, including cache-safe SSR/indexability, authenticated mutations, secure revalidation on publication/change and meaningful empty states.
- **C6:** Implement Discussions API, authenticated submissions, mandatory server-side CAPTCHA, rate limiting, moderation UI/commands, safe rendering and abuse/security tests.
- **C7:** Implement transactional notifications, preference/consent flows, async/outbox delivery, email adapter and optional configured SMS adapter; provide local development delivery sink.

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
2. **Autonomous execution authorization:** the owner now authorizes the coordinating Codex agent to perform the remaining task IDs sequentially, and to delegate non-conflicting tasks to sub-agents when supported, without requesting a new prompt per task. Follow `AUTONOMOUS_EXECUTION.md`. Complete and verify one task before promoting the next dependent task; do not interpret autonomy as permission to skip checks or expand scope.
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


## 15. Owner Decision Record — 2026-11-21 (current, overrides historical conflicts)

**Authority:** These decisions were made after the original A1/A2 plan. In case of contradiction, this section and the approved current design authority in `DESIGN.md` take precedence over historical proposals; `AUTONOMOUS_EXECUTION.md` controls *how* remaining tasks are executed, not product scope.

1. **Design:** Retain the approved Quiet Luxury homepage and public navigation; refine article typography, reading width and responsive behavior in Phase B QA rather than reopening Phase A. Use the actual owner's photo and dedicated `.NET` glass-panel hero asset already present in the repository; never substitute a fictional portrait. All draft case-study assertions require editorial approval before public launch.
2. **CMS-first architecture:** All Home/About content, career data, articles, case studies, resources, nav-relevant featured lists, translations and metadata are managed from Admin. Reusable Next.js templates consume versioned DTO contracts through a content repository/data adapter; static prototype HTML is a reference, not the production CMS. Draft and unpublished content must never leak through unauthenticated API/SSR/cache, sitemap, search or metadata endpoints. Publication/unpublication, slug and translation changes must update redirects, metadata, listings, RSS/sitemap and cache coherently.
3. **Reader accounts:** Public reading remains anonymous. Commenting requires a signed-in, email-verified reader. Registration: display name, unique username, email and password. Login with username or email and password. Profile, logout, password change and verified-email recovery are MVP. Phone number and SMS recovery are optional until a real SMS provider and prior verified phone exist; social login is V1+. Use built-in ASP.NET Core Identity and secure sessions. Distinguish reader permissions from admin/editor/moderator permissions; MFA is mandatory for privileged users.
4. **Discussions:** Both articles and project/case-study pages have comments and replies (maximum two levels). Link comments to stable content IDs, not slugs, with locale recorded. New comments and replies remain Pending until admin moderation. Use safe plain text or strictly sanitized rich text; never expose guest email/private data. Support pagination, admin replies, audit trail, abuse reports and moderator queues.
5. **CAPTCHA:** Cloudflare Turnstile is preferred, required for each public comment/reply including signed-in users. Backend must validate using Siteverify and a replaceable verifier abstraction; production verification fails closed. Pair with rate limiting/abuse controls. Never treat client widget completion as successful verification. In environments where Turnstile is not reachable, report the blocker and use a **configured alternative provider**, not a production bypass. A mock verifier is permitted in local test-only configuration and must be impossible to activate in production.
6. **Notifications:** Distinct transactional account/security notices and replies/moderation notices; user-controlled email preferences, separate opt-in marketing/newsletter consent; optional SMS after verification. Durable async delivery, bounded retries, idempotent events and local non-sending development adapter. No promotional emails without explicit consent.
7. **Review and release:** Owner explicitly authorizes coding/verification of Phases B–E as a continuous **local release-candidate** effort once current A3.3 work is reconciled. Do not require owner approval after every internal task. Do **not** deploy publicly, publish unapproved claims, send real messages, connect paid services, rotate production secrets, overwrite owner data or make irreversible changes without separate authorization. If a service credential or personal fact is missing, leave a functional adapter, a documented blocker and a safe draft/disabled state; continue independent tasks.
8. **Documentation status:** The uploaded `EXECUTION_STATUS.md` snapshot has A3.3 In progress. Check repository truth before editing or reassigning that task. Older A1/A2 proposals and validation claims in `DESIGN.md` are historical and must not control the current design.
9. **Release acceptance:** A complete local running web + API + database + CMS + reader auth + comments/moderation/CAPTCHA integration + notification adapters + newsletter/contact + resources + multilingual SEO, tested through representative E2E journeys. Third-party delivery and public launch remain explicitly gated until configured and authorized; tests may use documented safe sandbox providers.

### Operational pointers

- `AUTONOMOUS_EXECUTION.md`: continuation sequence, agent division, acceptance tests, stop rules, final handoff.
- `EXECUTION_STATUS.md`: factual task progress and evidence; keep it current, never infer `Done` from these instructions.
- `DESIGN.md` → **Current design authority**: finalized visual/UX decisions versus historical proposals.
- Security references (implementation verification): Cloudflare Turnstile Siteverify https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ ; ASP.NET Core Identity https://learn.microsoft.com/en-us/aspnet/core/security/authentication/identity-configuration?view=aspnetcore-10.0 ; Next.js revalidation https://nextjs.org/docs/app/getting-started/revalidating . Check current package APIs before coding.
