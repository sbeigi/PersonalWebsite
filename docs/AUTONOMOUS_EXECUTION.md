# Autonomous Delivery Protocol — Personal Branding Platform

**Version:** 2026-11-21. **Purpose:** Convert approved prototypes into a working, locally verified release candidate. **Authority:** Owner's explicit request to let Codex agents finish the application and return for one integrated review. This protocol implements `PROJECT_PLAN.md` section 15; it does not grant authority to launch a public site or make external/irreversible changes.

## 0. Source-of-truth order and status

1. Current owner decisions in `PROJECT_PLAN.md` §15 and the approved *Current design authority* in `DESIGN.md` supersede older rejected A2 proposals and historical review restrictions.
2. The rest of `PROJECT_PLAN.md` defines scope, stack and quality targets.
3. This file defines task orchestration, acceptance criteria and bounded autonomy; it does not invent new product features.
4. `EXECUTION_STATUS.md` is evidence of actual work only. It is **not** task authorization and must never be used to claim unrun tests passed.
5. Actual repository code and live working-tree/agent claims override a stale upload snapshot. Preserve user modifications and uncommitted work.

**Snapshot on handoff:** A1/A2 approved; A3.1 provisionally approved (reading-width/type polish deferred); A3.2 approved; **A3.3 recorded In progress**. B–E not started according to supplied tracker. Verify the repository and reconcile A3.3 before implementation. The owner has authorized finishing the remaining internal tasks continuously without returning for prompt-by-prompt permission. If A3.3 is active in another session, do not edit its claimed files concurrently; finish or coordinate handoff first.

## 1. Non-negotiable boundaries

- Implement the **entire local MVP** of public site, admin CMS, identity, discussions/CAPTCHA, notifications, newsletter, resources, SEO, tests and local deployment configuration. Avoid resuming design-only preview iteration. Migrate or reuse the existing `docs/previews/A2`, `A3.1`, `A3.2`, `A3.3` only as approved visual/behavior references. Do not simply iframe or screenshot prototypes into production.
- Work on bounded task IDs, one verified dependency at a time, **without asking the owner for another prompt between tasks**. Delegation to multiple Codex sub-agents is allowed **when the environment supports it** and file ownership is explicitly partitioned; otherwise work sequentially.
- Do not auto-create Git commits, push, open PRs, publish to external hosts, send real email/SMS, buy services, use credentials, rotate secrets, publish unreviewed claims or run destructive migrations against non-test data without separate owner authorization. Git history and owner working-tree changes must remain untouched.
- **No fake production success:** local mock providers, test CAPTCHA keys, sample content and dev mail sinks are allowed only behind explicit development/test configuration. Production must fail closed on missing auth/CAPTCHA/secrets; missing email/SMS service must be clearly shown as **not configured**, not as delivered. Record launch blockers. Do not hardcode credentials/production secrets or private resume details.
- No publication of internal architecture, client names, employers, exact metrics or private contact information without explicit review. User-supplied professional facts can live as private drafts. Use owner-approved portrait and hero assets; avoid fabricated endorsements and invented translations.
- Favor maintainable .NET 10 + PostgreSQL + Next.js without Redis, brokers, microservices or K8s unless a specific current need is proven. External failures must not block independent, testable local development.

## 2. One-time inventory / reconciliation (Task R0)

Before any edit:

1. Confirm repo root, `git status --short`, branch, project layout, current `AGENTS.md` chain, existing app/package files, dotnet/npm availability, A3.3 assigned files, and whether active concurrent work exists. Never reset the tree or overwrite a non-agent change.
2. Read *only* relevant `PROJECT_PLAN.md` sections, `DESIGN.md` current authority and `EXECUTION_STATUS.md`; inspect preview assets and available Skills where applicable. Treat historical design paragraphs as provenance, not work orders.
3. Map existing implementations to task IDs; **skip** code generation already finished and demonstrated by working tests. Stop if live A3.3 work would conflict; otherwise reconcile/finish it. Do not falsely mark completed tasks based on design previews.
4. Record the actual repo inventory, any contradictions, active claims, and ownership scope in `EXECUTION_STATUS.md`. Add brief architecture/contracts notes (`docs/ARCHITECTURE.md`, `docs/API_CONTRACTS.md`, `docs/DECISIONS.md`) only if they do not already exist. Capture API contracts before independent frontend/backend agents branch off.
5. Verify current CLI/package APIs and compatible stable versions using authoritative docs or installed SDKs; honor pinned package locks and do not upgrade blindly. If network/proxy prevents restore, record precisely and implement independent tasks where feasible.

## 3. Coordinated workstreams and file ownership

**Coordinator:** reads AGENTS/plan/status, owns `docs/EXECUTION_STATUS.md` and shared contract/architecture decisions, assigns bounded tasks, reviews merges and gates, runs integrated tests, resolves conflicts. Other agents **must not independently edit the shared status or shared contract files**; they report evidence to coordinator.

| Workstream | Ownership boundary | Dependencies / handoff |
|---|---|---|
| Public Frontend | `apps/web/**`, public UI and routes | Agreed DTOs/locales; never edit `apps/api/**` |
| API/Content | `apps/api/**` or `src/api/**`, persistence/migrations, DTO mappings | Agreed API contract; sole migration owner |
| Identity/Security | Isolated Identity/Discussions/Abuse/Notifications feature folders **as delegated by API coordinator** | Agree identity and content-target interfaces before edits; do not race shared startup/migrations |
| QA/Delivery | `tests/**`, Docker/CI, docs checks and read-only audits | Can start after runnable feature paths exist; coordinated config changes only |

Use actual repo conventions, not these hypothetical paths if the project already has a different structure. Never have two agents edit `package.json`, lockfiles, root configs, `Program.cs`, EF migrations or shared DTO/contracts simultaneously. When multi-agent tooling isn't available or coordination is unclear, coordinator performs tasks sequentially. Small focused edits and targeted tests are preferable to broad rewrites.

## 4. Implementation backlog and acceptance checkpoints

**Status progression:** `Not started → In progress → In review/Done` (or `Blocked`). For this autonomous run `In review` denotes needs a bounded coordinator check, **not** owner approval after every task. Move to `Done` only with actual evidence. Track partial completion per task. Do not postpone core security tests until the end.

### Phase A closure

- **A3.3:** Reconcile any still-running Codex session; finish or accurately report current reader identity, comments/moderation, CAPTCHA and notifications preview/contract work. Preserve owner-approved A2/A3.2. Record preview correctness, remaining design nits and mock boundaries. When needed, transition design gate to implementation based on explicit owner authorization; do not wait for another design prompt.

### Phase B — Production public/frontend

- **B1:** Initialize or reuse a **single** Next.js App Router/strict TS/Tailwind project with format/lint/typecheck/test/build scripts. Do not duplicate an existing app. Copy approved assets into the correct public asset location with licenses. Smoke-load a production route.
- **B2:** Shared design tokens/typography/logo, navigation, mobile header, footer, light/dark, `fa/en/tr`, proper `lang`/`dir`, locale-aware URLs, usable 320–1440px layout; language switching only to real translated pages. Tests cover LTR/RTL and code isolation.
- **B3:** Real homepage template using typed local data provider (not literal content inside components), responsive approved photo and `.NET` hero visual, featured projects/articles/resources/CTA. Preserve Quiet Luxury. No fictional public proof.
- **B4:** Build content-driven About, article list/detail, project list/detail, resources list/detail, newsletter, contact templates. Tables, diagrams, MDX-safe blocks and syntax highlighting; wide readable article column, meaningful TOC, responsive case-study diagrams and accessible resource format labels. Add sensible empty/error/loading states. Do not ship links to fake content.
- **B5:** Semantic SSR/SEO, locale metadata, correct canonical/hreflang, JSON-LD, OG, RSS, sitemap and robots; public draft content excluded, real no-index preview. Test metadata for each available locale.
- **B6:** Reader register/verify/login/recovery/profile/session/notification-preferences pages. Consistent validation, expired-link and generic recovery messages. Use typed auth adapter; do not assert real auth until C2 is integrated.
- **B7:** Reusable article/project discussion component, signed-in composer + CAPTCHA UI, replies/pagination/status states, protected admin shell with content editors/media/moderation views. Typed mock adapter is a temporary seam, not a substitute for working production APIs.

**B gate:** Production app runs/builds and previews match approved visual direction. Server-bound pages may still use explicitly marked test adapters until C integration. No mock content or mock CAPTCHA leakage into production mode.

### Phase C — Backend, content CMS, real user flows

- **C1:** ASP.NET Core 10 API, modular monolith boundaries, PostgreSQL/EF Core migrations, API contract/OpenAPI, health checks, consistent ProblemDetails, dev Compose. DB/test data isolated. Migration and restore path reproducible.
- **C2:** ASP.NET Core Identity: unique username/email, verified email, secure hash/lockout, sign-in/out, verified-email reset, profile, sessions as appropriate; separate owner/admin/moderator roles with server policies, admin MFA, secure cookies/CSRF and audit. No self-service privilege elevation. Negative authorization tests required.
- **C3:** Role-protected CMS CRUD for Home/About/Career, articles, projects, resources and translations. Support stable IDs, per-locale slug, controlled Draft/Review/Published/Archived, optimistic concurrency, draft preview, revision/audit and SEO fields. Publish/unpublish must reflect in listing/detail/search/metadata without touching source code. Content sanitized before rendering; uploads/media ownership handled securely.
- **C4:** Media/resource upload & download with content-type/extension/size validation, secure storage adapter, immutable version metadata/license, quotas and safe download paths. Non-public files must not be reachable by guessing URLs; malware-scanner seam documented and production policy explicit.
- **C5:** Connect public Next.js and admin to live APIs via server-safe typed provider; private preview isolated from public caches; implement coherent invalidation for publish/unpublish/edit/slug/translation/media, lists, RSS, sitemap, metadata. Secure server-to-server revalidation hook; avoid static permanently stale pages. Handle API unavailability without leaking drafts or secrets.
- **C6:** Real comments/replies tied to stable target IDs and locale; **login + email-verified account required**; **every submit requires server-verified CAPTCHA**, including authenticated accounts; Cloudflare Turnstile preferred with replaceable verifier; replays/expired/invalid tokens rejected; production fail-closed. Add IP/account rate limits, payload limits, safe text, spam rules, Pending moderation by default, admin approvals/replies/bulk controls and audit. Never show unapproved comments publicly, including cache/search/SSR. Test all negative paths.
- **C7:** Async notification/outbox module with idempotent delivery/retry and preferences for replies/moderation and account emails, separate newsletter consent; email provider abstraction and **dev-only sink**. Optional verified-phone SMS adapter is **conditional**, not a fake complete flow. If no live provider credentials, demonstrate test delivery and explicitly mark external delivery blocked.

**C gate:** Test operator can register (using local test email sink), log in, add a comment with a development verifier, see Pending, approve as admin, see published comment, edit an article in Admin, publish, and observe correct public locale route/cache behavior. Production CAPTCHA must reject missing config/invalid token. MFA and privilege checks verified.

### Phase D — Integrations and finishing flows

- **D1:** Newsletter consent + double opt-in + unsubscribe + preferences + admin list; marketing emails never sent without active consent, local delivery sink/test mode for verification.
- **D2:** Contact form with anti-spam/size limits, safe private admin inbox and reasonable data retention/deletion; local test mode without inventing delivery.
- **D3:** Verified LinkedIn/GitHub external links, safe sharing metadata; *no* unofficial scraping or unauthorized OAuth/publishing. Missing access is an explicit optional blocker, not a failed core feature.
- **D4:** Privacy-respecting analytics integration seam/basic admin counters from real local records; no fake audience counts.

### Phase E — Validation / handoff

- **E1:** Unit, integration, negative-security and E2E suites across SSR/API/DB/admin/auth/verification/moderation/notifications/newsletter/resource flows; test database migrations and a failed external adapter. No `Done` if critical suites are skipped without evidence.
- **E2:** Responsive/RTL-LTR and browser QA at 320/390/768/1024/1440, keyboard/focus/semantics, contrast, WCAG 2.2 AA target, Lighthouse performance 90+, accessibility 95+, SEO 95+ where measurable. Check page overflow, article prose/code width, portrait crop, colors, dark mode, labels and responsive admin. Fix observed regressions. Record unavailable real-user Web Vitals as unmeasured rather than passed.
- **E3:** Reproducible local Docker Compose, env examples (no secrets), deployment architecture/runbook, migration/rollback and backup/restore test/documentation, health/readiness checks, CI templates, simple staging instructions. No production deployment without owner approval.
- **E4:** Final full-scope walkthrough, acceptance matrix and evidence; classify `complete / partially implemented / externally blocked / not started`; identify content verification, actual accounts/provider/domain credentials and launch blockers. Produce **one concise Persian handoff** with how to run web/API/admin, demo/test flows, test commands/results, notable risks and owner review checklist. Owner then reviews before public launch.

## 5. Core contracts to settle before delegating

These may be adapted to existing code, but agree semantic invariants first:

| Contract | Required invariants |
|---|---|
| `ContentIdentity` | Stable opaque ID; `ContentType` Article/Project/Resource/Page; translations share parent/group ID; per-locale slug, publication state and timestamps |
| `ContentRead` | Public API only returns published/reviewed locale; private draft preview requires signed expiring preview authorization; 404/410/redirect behavior and ETag/cache defined |
| `ContentWrite` | Version/concurrency token, Role/Policy, validation/sanitization, audit, per-locale SEO and revalidation event after successful transaction |
| `Reader` | Username/email uniqueness, verified contact status; protected server session; public profile excludes contacts and security flags |
| `Discussion` | Stable target ID + type + locale; author identity; parent only same target; max depth 2; moderation status; pagination; safe rendering |
| `Captcha` | `ICaptchaVerifier` or equivalent; server verification with timeout; prod fail-closed; test implementation wired only in test/dev |
| `Notifications` | Event ID deduplication, recipient preferences, transactional vs marketing consent, bounded retries, safe contact data, delivery status |
| `Resources` | Immutable versions, licenses, approved file metadata and controlled download authorization, checksum when feasible |

Use DTOs with documented HTTP errors (401/403/404/409/422/429/503), OpenAPI, integration tests and an explicit API ownership boundary. Ensure identity, CMS and public site agree on locale, ID and session conventions before independent agents proceed.

## 6. Mandatory integration and security journeys

1. Anonymous visitor opens `/fa`, switches to `/en`, and sees only available reviewed English content; `/tr` handles unpublished translations honestly. Canonical/hreflang and sitemap contain only published pages.
2. Owner signs into admin with MFA, creates article and project drafts, edits translation/SEO, previews privately, publishes and confirms public SSR/list/detail/metadata/cache changes without rebuild; unpublishes and verifies public disappearance. Drafts never appear in public API or search.
3. Reader registers, receives a test-only verification email, verifies, logs in using email or username, changes profile, and uses verified-email password reset. Recovery for nonexistent account does not leak account existence. Reader cannot access admin API.
4. Signed-in reader opens article and case study, submits a comment with valid test CAPTCHA, sees Pending; missing/invalid/replayed CAPTCHA and rate-limit violations are rejected. Admin approves/rejects/replies; public can see only Approved, threads capped at 2 levels. Comment author receives preference-compliant test-only notification.
5. Reader can opt into newsletter with distinct consent, confirms and unsubscribes. Contact form stores safely in private admin inbox, secrets/PII absent from logs and public JSON.
6. Resource is uploaded through authorized admin, scanned/validated per configured policy, listed with locale/version/license metadata, downloaded securely, and archived correctly. Unauthorized and path-traversal cases fail.
7. Mobile 390 and 320px: navigation, article body, code horizontal scroller, account forms, CAPTCHA state, comments, resource cards and admin editor fit without page-level horizontal overflow.
8. Production-mode security smoke: absent CAPTCHA secret/provider, missing admin MFA, development mail sink accidentally enabled, or unsigned revalidation request **cannot succeed silently**.

## 7. Token use, completion and recovery

- No second product PRD, global replan, UI redesign or fresh implementation of already-working components. Use thin task briefs linked to stable docs. Avoid reading huge historical design notes when current authority suffices.
- Each task: inspect small scope; write precise change; run targeted automated checks; record actual evidence; pass coherent next steps. Prioritize testable value over token-heavy narration. Don't regenerate entire files for small changes.
- On failure: reproduce with a focused check, attempt at most two bounded fixes, then record exact blocker and continue **independent** work. Never silently skip failing tests or reduce required security.
- Maintain tracker: owner, task ID, file claims, completion condition, actual files, commands/results, caveats, dependency. No project-wide edits from a subordinate agent. Coordinator reconciles actual results; finish without claiming `Done` when blocked.
- If context/session/tooling ends, write `docs/HANDOFF.md` with the exact next task, current branch/dirty files, successful and failed commands, blockers and remaining checklist; the next Codex session resumes without re-planning. **Continuous execution means proceed within available sessions, not a promise of unattended background activity.**

## 8. Final required artifacts

- Runnable production-structured frontend, API and PostgreSQL local stack; actual CMS/admin UX, not only static `docs/previews`.
- Tests and evidence, documented local dev credentials *setup* (no actual passwords), sample safe content, environment examples, operations guide and CI workflow definitions where possible.
- Completed `EXECUTION_STATUS.md` (accurately), `docs/RELEASE_READINESS.md` (scope/evidence/gaps), and concise Persian final handoff.
- Public production publishing and externally delivered emails/SMS remain owner-approved follow-up actions if access or approval is absent.
