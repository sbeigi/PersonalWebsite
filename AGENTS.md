# Codex Agent Instructions — Personal Branding Platform

## Current authorization and authority

- The owner has approved the Quiet Luxury visual direction and authorized **continuous local implementation through a tested release candidate**. Follow `docs/PROJECT_PLAN.md` (especially section 15), `docs/DESIGN.md` (**Current design authority**), and `docs/AUTONOMOUS_EXECUTION.md`. Historical rejected design proposals and one-task-per-owner-message rules have been superseded for this **one authorized autonomous delivery run**.
- Read `docs/EXECUTION_STATUS.md` before work, reconcile **actual** repository/working-tree state, and update its factual progress. Uploaded snapshot records A3.3 `In progress`; do not overwrite concurrent A3.3 work or assume it is done.
- Do not re-plan the product, restart A1/A2, recreate rejected previews or leave the main site in `docs/previews`. Preserve approved visuals and migrate them to one real Next.js frontend + ASP.NET Core 10/PostgreSQL CMS.

## Execution and collaboration

- The coordinating agent may sequentially advance the documented B–E task IDs without new owner prompts; delegate to sub-agents only when supported and with non-overlapping file scopes. Agree API/contracts before parallel work. Coordinator exclusively edits `docs/EXECUTION_STATUS.md` and other shared contract/status files; sub-agents send results to coordinator.
- Inspect Git status, existing files and file claims before editing; protect owner changes. Never `reset --hard`, force push, delete unknown files, or automatically make commits. No public deployment, paid/external actions, live email/SMS, real-account changes, unreviewed professional-publication claims, destructive production migrations or secrets modification without explicit owner approval.
- Complete and verify a small task before its dependent task. Keep application runnable, do focused tests and record exact commands/results. Never claim an unexecuted check passed. If blocked, document and continue safely on independent work; use `docs/HANDOFF.md` for resumability.

## Non-negotiable feature/security requirements

- Fully admin-managed, translated, SEO-ready Home/About, Articles, Projects, Resources and media; no hardcoded production content. SSR/dynamic route and cache invalidation must respect publication status and locale.
- ASP.NET Core Identity reader accounts (username/email login, display name, verified email, secure recovery, profile) **plus** restricted admin/moderator roles with MFA for privileged users.
- Logged-in readers can comment/reply on articles and case studies; every submission requires **server-verified CAPTCHA** (Turnstile preferred; replaceable, production fail-closed), rate limits, sanitization, and Pending→moderation before publication. No public leak of private contact fields or unapproved comments.
- Replies/account transactional notifications, separate opt-in newsletter consent, durable local/test delivery and configurable real provider adapters. No fake successful delivery; optional verified SMS recovery if properly configured.
- Preserve verified professional facts and actual owner photo; don't invent achievements, translations, sensitive project details or citations. Support `fa` RTL and `en/tr` LTR; WCAG 2.2 AA target, frontend QA, release gates and security tests.

## Handoff

Report concisely in Persian: task ID, changed files, functionality, checks and outcomes, blockers, what remains; keep `docs/EXECUTION_STATUS.md` accurate. Proceed to the next authorized dependency until the complete local release candidate is tested. End with an owner review packet, not an unauthorized public launch.
