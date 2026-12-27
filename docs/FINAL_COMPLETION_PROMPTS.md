# Final completion prompts

Prepared December 27, 2026. Run these three prompts **one at a time**, in order, with DeepSeek V4 Flash or another coding agent. Each prompt is self-contained. Copy only its fenced text into the agent. This document does not execute or authorize a public deployment.

## How to use

1. Run Prompt 1. Review its result and resolve any baseline conflict before continuing.
2. Run Prompt 2 after Prompt 1 passes. Supply missing content or credentials privately when needed; never paste secrets into reports or this document.
3. Run Prompt 3 after Prompt 2's local prerequisites pass. An externally blocked check remains open until actually verified.

If a phase stops, rerun the same prompt after resolving its blocker. The agent must inspect and resume completed work, not start again. Each phase ends with a short English report and factual checkpoint in `docs/EXECUTION_STATUS.md` and `docs/HANDOFF.md`. No additional implementation phase or new product plan is required.

### Audit baseline — historical evidence, not a checkout instruction

- Local branch: `main`; HEAD: `44df5b7eb04bf3764f10bdd7d87b737b47fedc44`.
- Live remote main verified during the audit: `b31b217f5273ad29cf5e7cb933e03c00a4a10e4b`, four commits ahead.
- Local modifications: `apps/api/Content/TaxonomyEndpoints.cs`, `tests/content-aggregate-api.mjs`, `docs/API_CONTRACTS.md`, `docs/EXECUTION_STATUS.md`.
- Validate run `49278271943` failed the older HEAD's aggregate API step. Validate run `49402059115` passed both jobs for `b31b217`, including PostgreSQL migration/persistence and CMS/MFA/SSR integration checks.
- Remote main already contains structured Home/About/Project/Resource CMS, article metadata, taxonomy, revision restoration, public projections, analytics and extensive tests. Older local documents describe some of this as unfinished.
- The remaining confirmed production gaps were unconditional public `noindex`, no real production upload scanner, and an unverified production transport/configuration/recovery path. Contact requires actual CAPTCHA configuration. Real email delivery was not verified.

Recheck all of this before acting. Do not pin future work to an obsolete SHA or attribute historical CI to a modified tree.

### Fixed release scope

Finish the existing Quiet Luxury website: Persian/English/Turkish public pages, CMS, articles/projects/resources, media, contact inbox, essential SEO, admin MFA, persistence and recovery. Preserve the actual portrait and verified professional facts.

Keep already working optional features. Do not delete reader accounts, comments, newsletter, analytics or their data. When email-dependent public flows cannot operate, make their unavailability explicit and prevent misleading submissions; preserve admin login/MFA and recovery access. Live email integration and optional-feature expansion do not delay this reduced first release. Never weaken security for an enabled feature.

Do not add a new architecture, redesign, enterprise infrastructure, broad cleanup or another backlog. Historical checklist items are not automatically release blockers. Stop only for concrete safety/data-integrity blockers, unavailable required inputs or execution restrictions; continue independent authorized work where possible.

## Prompt 1 — Baseline, indexing and production uploads

```text
Implement Phase 1 only of docs/FINAL_COMPLETION_PROMPTS.md in the
PersonalWebsite repository, initially /workspaces/PersonalWebsite.
Do not execute Phase 2 or produce another project plan.

Read this document, applicable AGENTS.md, current EXECUTION_STATUS.md,
API_CONTRACTS.md and the current design authority. This explicit reduced
scope and one-phase boundary supersede historical continuous-execution
and broader MVP checklist instructions for this invocation. Report in English.

INSPECT FIRST
Record branch, HEAD, dirty files, live remote main and accessible CI for
the exact relevant SHA. The audit found local HEAD 44df5b7 and remote main
b31b217, with four overlapping local changes in TaxonomyEndpoints.cs,
content-aggregate-api.mjs, API_CONTRACTS.md and EXECUTION_STATUS.md.
Remote b31b217 had green Validate 49402059115 and substantial newer CMS
work. Treat these as historical facts to recheck, not a target to reset to.

TASKS
1. Establish one coherent candidate baseline containing the newer completed
   functionality while preserving owner work. Compare local deltas with
   remote implementation before carrying anything forward. Do not simply
   overwrite newer code with the older modified files. Do not switch the
   owner's branch, automatically stash, commit, reset or discard changes.
   If necessary, use a separate detached worktree without creating a branch;
   record its absolute path for subsequent phases. Stop and explain any
   conflict whose intended behavior cannot be established safely.
2. Inspect existing metadata and implement only the missing indexing policy.
   Add explicit production indexing opt-in; default off. With opt-in and a
   valid public origin, eligible published public pages must not inherit
   noindex. Private/account/admin/preview, missing, error and unpublished
   translations remain excluded. Inspect robots.txt, locale-prefixed private
   paths, canonical/hreflang and sitemap/feed behavior. Do not blanket-enable
   indexing or expose unpublished URLs. Do not rebuild existing SEO features.
3. Inspect production media behavior. Production currently requires an
   IUploadScanner but only test implementations were found. Wire one real,
   bounded scanner through the existing seam using the simplest practical
   local integration. Preserve format/size/path/quota checks. Missing,
   timed-out, failing or rejecting scanners must reject uploads. Never use
   an always-clean stub or disable the production requirement. Add only
   demonstrated scanner runtime dependencies and document their configuration.

PRESERVE
Quiet Luxury, actual portrait, fa/en/tr and RTL/LTR, existing architecture,
CMS contracts, publication/privacy guards, concurrency, revision history and
all completed features. Inspect installed Next.js guides required by
apps/web/AGENTS.md before web changes. Avoid unrelated refactoring, dependency
upgrades and migrations. Add a migration only for a demonstrated schema need;
never rewrite existing migrations.

VALIDATE
Run focused tests first. From apps/web run npm run build, npm run lint,
npm run typecheck, npm test and npm run test:regression in the appropriate
order. From the repository root run:
dotnet build apps/api/PersonalBranding.Api.csproj
dotnet run --project tests/MediaStorageSmoke/MediaStorageSmoke.csproj
git diff --check
Add meaningful tests for indexing on/off and real production scanner success,
rejection and unavailability. Use isolated temporary media; do not scan or
alter owner files. Existing test stubs alone do not prove the real adapter.

FINISH
Record candidate path, SHA and dirty delta; changed files; exact commands,
exit codes and actual results; any blocked/unrun checks; and Phase 2 handoff.
Update factual current status and only contracts/operations needed here.
Do not mark complete if required checks failed or were unrun. Stop and report
architectural/data-integrity blockers rather than redesigning around them.
No commit, push, public deployment, real-account changes, live messaging,
production migration or real-secret modification. Stop after Phase 1.
```

## Prompt 2 — Production configuration and usable launch flows

```text
Implement Phase 2 only of docs/FINAL_COMPLETION_PROMPTS.md. Start in
/workspaces/PersonalWebsite, then use the candidate path recorded by Phase 1
if it differs. Do not execute Phase 3 or generate another plan.

Read the prompt document, applicable AGENTS.md, current status/handoff,
API contracts and operations guide. The explicit reduced launch scope and
one-phase boundary override broader historical backlog instructions for
this invocation. Report in English.

INSPECT FIRST
Record actual branch/HEAD, dirty files, Phase 1 results and exact working
path. Historical audit remote main was b31b217 with green CI 49402059115;
that result does not certify newer changes. Confirm Phase 1's baseline,
indexing and real scanner work before modifying anything. Resume verified
work rather than reimplementing it. If a Phase 1 dependency is incomplete,
report it and do only independent Phase 2 work.

TASKS
1. Prepare one production configuration for the existing Next.js/API/Postgres
   stack. Inspect the actual intended hosting path. Current Compose is
   Development HTTP, while the API rejects HTTP in Production. Make one
   practical HTTPS route work through the BFF and SSR content reads. If TLS
   termination requires forwarded headers, trust only the configured proxy;
   never trust arbitrary client forwarding headers. Preserve secure cookies,
   CSRF, MFA, host/origin checks and transport rejection. Do not expose the
   database or unnecessary backend ports publicly.
2. Configure persistent database/media/key storage, non-root permissions and
   existing Data Protection certificate protection. Distinguish its key-ring
   certificate from the public TLS certificate. Use local test certificates
   and disposable credentials for verification. Keep schema changes controlled
   and opt-in. Document concise startup, restart and migration commands without
   changing real secrets or applying migrations to existing owner data.
3. Make the existing contact form work with server-verified Turnstile and the
   private CMS inbox. The web site key is a build-time variable; the API needs
   its secret and expected hostname. Configure examples and test local flow
   without contacting a real provider unless explicitly authorized. Never
   allow test verification or mailbox inspection in Production. Inbox-only
   contact delivery is sufficient; do not require notification email.
4. Apply the reduced launch policy and content readiness. Preserve working
   reader/comment/newsletter features and all their data. When real email is
   unavailable, make dependent public entry points explicitly unavailable and
   prevent misleading requests through both UI and server. Use minimal
   configuration controls only where needed; retain configured working flows,
   admin login/MFA and a practical admin recovery path. Do not start a new mail
   integration unless the owner separately chooses it. Inspect CMS content;
   use only supplied, approved facts and translations. Populate disposable
   fixtures to verify fa/en/tr presentation. Never invent production content
   or publish to a live CMS without explicit authorization.

PRESERVE
Approved visuals and architecture; Phase 1 indexing/scanner behavior; all
completed CMS, revision, concurrency, authorization and privacy guarantees.
No new dashboards, account functionality, optional integrations, redesign or
unrelated cleanup. Follow installed Next.js guidance for affected web code.

VALIDATE
Run docker compose config --quiet with the actual candidate configuration
and exact -f arguments, then test the production-mode stack locally.
Verify readiness, allowed HTTPS path, rejected insecure/untrusted traffic,
BFF login/MFA, CMS edit/publish/unpublish freshness, scanned upload/download,
contact CAPTCHA rejection, private inbox visibility and restart persistence.
Run focused regression tests for touched code and optional-flow controls.
Run web build/lint/typecheck/test/regression and API build when their code
changes. Keep test data isolated and all real external calls disabled.

MISSING OWNER INPUTS
If hosting, real CAPTCHA settings or approved content are absent, finish
all independent code/configuration work and list the exact required inputs.
Do not call placeholder/test-provider evidence a successful real integration.
Do not mark public launch ready while required external validation remains.

FINISH
Update short operations instructions plus factual status/handoff. Report
candidate path/revision/delta, changed files, exact commands/results, launch
policy, external prerequisites and Phase 3 handoff. Stop and report any
architectural or data-integrity blocker; do not broaden scope to solve it.
No commit, push, deploy, live messaging, real-account changes, production
migration or real-secret modification. Stop after Phase 2.
```

## Prompt 3 — Recovery, final verification and closure

```text
Execute Phase 3 only of docs/FINAL_COMPLETION_PROMPTS.md. Start in
/workspaces/PersonalWebsite and use the candidate path from the prior handoff.
Finish the reduced release candidate; do not create another plan or phase.

Read applicable AGENTS.md, the prompt document, current status/handoff,
workflow, operations guide and test safety instructions. The explicit reduced
scope overrides historical broader checklist requirements for this run.
Report in English. Preserve all owner changes.

INSPECT FIRST
Record candidate path, branch, HEAD and dirty delta. Verify Phase 1/2 outputs
and accessible CI for the exact relevant revision. Audit baseline b31b217
passed Validate 49402059115, but historical CI and narrative browser reports
do not certify this candidate. Do not rerun completed phases or rebuild
existing features. If prerequisites are absent, document them and continue
independent verification; do not declare unverified work passed.

TASKS
1. Perform one recovery drill using disposable local data only. Back up
   PostgreSQL, media and protected Data Protection keys; restore to a separate
   empty database and separate directories. Include access to the necessary
   test certificate/password without exposing them. Verify content/media reads
   and representative key-dependent behavior after restore. Never restore over
   the source database, erase named owner volumes or use production data.
2. Run existing regression and security checks against the actual candidate.
   Reuse current workflow fixture/environment setup instead of inventing a
   competing harness. Use separate fresh databases for migration/persistence
   tests and separate fresh auth/MFA fixtures where runners mutate accounts.
3. Verify the final production-mode configuration and public presentation.
   Cover all three locales, RTL/LTR, Home/About, articles/projects/resources,
   contact, admin MFA, CMS publication freshness, resource downloads, privacy,
   indexing opt-in and unavailable optional flows. Use the existing CDP harness
   with an explicitly available Chrome binary and representative widths
   320/390/768/1024/1440. Check keyboard/focus, form labels/errors, contrast,
   portrait and overflow. Inspect rendered canonical/hreflang, sitemap/feed
   inclusion and draft/unpublished exclusion. Run performance diagnostics for
   conspicuous regressions; arbitrary numeric scores are not blanket blockers.
4. Fix only demonstrated P0 defects in this reduced release scope, then rerun
   affected checks. Record P1 improvements without implementing them. Produce
   one concise owner release packet and correct contradictory current-summary
   sections in status/readiness/handoff/operations documents. Preserve clearly
   labeled historical records; do not regenerate the whole project plan.

VALIDATION COMMANDS
From apps/web, with dependencies and the appropriate build available:
npm run build
npm run lint
npm run typecheck
npm test
npm run test:regression
npm audit --omit=dev

From the repository root, using the existing isolated fixture/environment
instructions rather than production connection strings:
dotnet build apps/api/PersonalBranding.Api.csproj
dotnet run --project tests/PostgresSmoke/PostgresSmoke.csproj
dotnet run --project tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj
dotnet run --project tests/EmailAdapterSmoke/EmailAdapterSmoke.csproj
dotnet run --project tests/MediaStorageSmoke/MediaStorageSmoke.csproj
node tests/full-stack-integration.mjs
node tests/content-aggregate-api.mjs
node tests/security-runner/run.mjs
git diff --check

Inspect and run existing safety tests appropriate to these runners. Use the
workflow's FullStackSmoke seeder and required legacy/MFA fixture variables.
Do not reuse a mutated MFA admin across incompatible runners. Email smoke
uses a fake provider and does not certify actual email delivery. Use pg_dump
-Fc and pg_restore --exit-on-error with explicit isolated source/restore
targets; record the complete safe commands without credentials. Use the
existing CDP script with explicit loopback URLs, --chrome and --widths.

PRODUCTION AND EXTERNAL CHECKS
Local production-mode tests are required in addition to Testing-mode CI.
If real CAPTCHA credentials, approved content or deployment access are absent,
state exactly which final checks remain external. Do not enable a fake
production provider. No real message sending or public deployment is allowed
without separate owner authorization. Do not claim full WCAG conformance
from an automated score or require unavailable real-user performance data.

FINISH
Report exact revision plus dirty delta, changed files, test commands and exit
results, restore evidence, defects fixed and every blocked/unrun check. If
new CI requires an owner commit/push, state that requirement instead of
claiming historical CI covers local changes. Give a clear verdict:
- LOCAL CANDIDATE VERIFIED, with explicit external launch actions; or
- BLOCKED, with the smallest exact remaining actions and evidence.
Only declare READY FOR PUBLIC RELEASE after required production/external
checks and owner content approval are actually satisfied.

Stop and report architectural/data-integrity blockers. Preserve Quiet Luxury,
the actual portrait, architecture, working optional features and existing data.
No new features, broad refactors, automatic commits/pushes, deployment,
production migration or real-secret/account changes. Stop after this phase.
```

## Completion boundary

The project is finished when the identified candidate passes the focused checks, the production configuration and recovery drill work, approved multilingual content is present, CMS/media/contact function, and public indexing is correct without privacy leaks. Deferred optional features do not reopen the release scope. Public deployment remains the owner's separate approval/action.
