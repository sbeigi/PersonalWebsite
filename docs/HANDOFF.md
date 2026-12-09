# F0 handoff — 2026-12-09

HEAD at start: `746c179e5e698aa1074bad741a723dd335fb0dcd` on `main`; clean tree. This differs from manager baseline `b0bd253a091aee9c11f356831084dc788e080c89`. No checkout/history changes. F0 only; do not begin F1 before independent audit.

Added root `.gitignore` and `.github/workflows/validate.yml`. 280 tracked test `bin/obj` files were identified and retained. The test runs changed generated tracked outputs; only those generated paths were restored to their original versions. Frontend gates passed (build/lint/typecheck, 22 web tests, 5 regressions); API build passed; EmailAdapterSmoke 10 assertions, MediaStorageSmoke 17 checks and security runner self-tests 4/4 passed. `npm ci` reported two advisories (one critical); no dependency updates were applied. CI has not yet run.

PostgreSQL 17 is required by current Compose and test guide. Docker WSL 29.7.2 is available, but `docker pull postgres:17` and `postgres:17-alpine` stalled after downloading layers; both pulls were interrupted. No test container/volume was created. The unrelated `cinematicket-postgres-1` on host port 5432 was not touched. API liveness returned 200; readiness returned 503 with deliberately unreachable DB. Testing security runner subset: 3 passed / 0 failed / 4 not run. Next.js production startup with local `API_BASE_URL` was rejected by tool policy (`blocked by policy`), and was not bypassed. DB migrations and Web→BFF→API→DB populated/authenticated flow remain unverified. See newest F0 section in `EXECUTION_STATUS.md`; older HEAD/database statements below are historical.

Sensitive input inventory: `docs/inputs/Resume_FA.pdf` and appsettings configuration files were identified by filename only; contents were not printed. No tracked `.env`/PEM/PFX/key file was found.

## Local startup commands

For the Compose development stack, run from PowerShell (WSL Ubuntu Docker CLI; named Compose volumes persist across restarts):

```powershell
wsl.exe -d Ubuntu -u root -- bash -lc "cd /mnt/s/Projects/PersonalWebsite && export LOCAL_DB_PASSWORD='replace-with-a-local-only-password' && export Database__MigrateOnStartup=true && docker compose -p personalwebsite-dev up --build -d"
wsl.exe -d Ubuntu -u root -- docker compose -p personalwebsite-dev -f /mnt/s/Projects/PersonalWebsite/compose.yaml ps
```

Web: `http://127.0.0.1:3187`; API: `http://127.0.0.1:5187/health/live` and `/health/ready`; PostgreSQL: loopback port `54329`. Stop without deleting persistent local data:

```powershell
wsl.exe -d Ubuntu -u root -- docker compose -p personalwebsite-dev -f /mnt/s/Projects/PersonalWebsite/compose.yaml down
```

For disposable migration smoke only, follow `docs/testing/README.md`: PostgreSQL **17**, a new empty `personalbranding_test`, loopback port `55432`, and `TEST_DATABASE_CONNECTION` with `Pooling=false`. Never point it at Compose's `personalbranding` database. The image pull stalled on 2026-12-09, so those DB commands are instructions, not a passed result.

---
# Historical handoff snapshot — 2026-11-22 (superseded by F0 above)

## Current continuation — 2026-11-29

Latest stage 2 checkpoint: content body is kept as untrusted text so generic type syntax survives, with safe frontend rendering for headings, lists, quotes, tables and basic C# highlighting. A fresh WSL PostgreSQL 19 database passed eight migrations and the security runner 6/6 with a body-preservation assertion. Web build/lint/typecheck and 22 HTTP tests passed. See the newest stage 2 section of `EXECUTION_STATUS.md` for remaining implementation and the browser launch policy rejection. Stage 2 remains in progress.

Docker Engine inside WSL Ubuntu is available through `wsl.exe -d Ubuntu -u root -- docker`. An isolated PostgreSQL 19 container was started and stopped. All 8 migrations passed, the corrected security runner passed 6/6, and threaded pagination passed against the real API. See the latest WSL section in `EXECUTION_STATUS.md`. The content translation creation bug was fixed. B4–B7 remain incomplete for the reasons recorded there.

The current branch is `main` at `c5faabd`, with uncommitted application and documentation changes. See the top of `EXECUTION_STATUS.md` and `git status --short` for B4–B7 work and preservation state. Continue the remaining structured article/SEO and account flows listed there. Verify public comment pagination, resource downloads, moderation and Identity against a fresh isolated PostgreSQL database at the documented test stage. Run a populated local browser audit when the tool permits starting the web server with a local API fixture. Docker daemon was unavailable and the tool rejected the explicit local API_BASE_URL launch with `blocked by policy`. The snapshot below is historical.

Branch `main`, HEAD `0f9b191` (`Codex finished - switch to kilo code`); **working tree NOT clean**. No commits, pushes, deployments, real messages, secrets or production data changes have been made. All existing work preserved.

## Repository and preservation

Tracked generated `tests/*/bin` and `obj` artifacts are committed and must not be deleted or reset. Prior A3.3 preview ownership (docs/previews/A3.3/*) is preserved and not overwritten. Read root `AGENTS.md`, `docs/PROJECT_PLAN.md` §15, `docs/DESIGN.md` current authority, `docs/AUTONOMOUS_EXECUTION.md`, `docs/EXECUTION_STATUS.md`, `docs/API_CONTRACTS.md` and this file before resuming. Never treat an old tracker row as proof of completion.

## Modified and untracked files (2026-11-22)

Modified (tracked):
- `apps/web/src/app/api/backend/[...path]/route.ts` — BFF cancellation fix + `readBoundedBody` exported
- `apps/api/Content/ContentItem.cs` — ContentVariant: IsFeatured, ImageAltText, FeaturedOrder, hero action fields
- `apps/api/Infrastructure/AppDbContext.cs` — EF Core configs for new ContentVariant fields
- `apps/api/Content/ContentEndpoints.cs` — ContentWriteRequest, Valid(), Apply(), response projections, IsSafeUrl ordering and validation extended
- `apps/api/Persistence/Migrations/20261122045500_AddFeaturedOrderAndHeroFields.cs` — New migration (no DB connection/apply)
- `apps/api/Persistence/Migrations/20261122045500_AddFeaturedOrderAndHeroFields.Designer.cs` — Migration designer
- `apps/api/Persistence/Migrations/AppDbContextModelSnapshot.cs` — Updated model snapshot
- `apps/web/src/content/api-provider.ts` — ApiPublicItem flat fields: imageAltText, isFeatured, featuredOrder, heroPrimary/SecondaryActionLabel/Href
- `apps/web/src/content/home-provider.ts` — Rewritten: CMS-driven hero, featured filtering, URL validation, unavailable/empty distinction
- `apps/web/src/app/[locale]/page.tsx` — Passes available flag to HomeTemplate
- `apps/web/src/components/home-template.tsx` — available prop, unavailable state, CMS hero/imageAlt
- `apps/web/src/app/sitemap.xml/route.ts` — Rewritten: home only when published, supported routes only, require PUBLIC_SITE_URL, honest 503, noindex preserved
- `apps/web/src/components/admin-content-editor.tsx` — Flat-field DTO alignment, FeaturedOrder input, new CMS fields exposed in admin UI (all 3 locales)
- `docs/EXECUTION_STATUS.md` — updated with new evidence
- `docs/HANDOFF.md` — this file
- `docs/RELEASE_READINESS.md` — updated
- `apps/web/package.json` — added `test:regression` script
- `tests/e2/cdp-audit.mjs` — fixed `deferred()` reject + `Fetch.requestPaused` error handling
- Build artifacts in `tests/*/bin` and `tests/*/obj`

Untracked:
- `docs/RELEASE_READINESS_FA.md` — Persian release-readiness report
- `apps/web/tests/bff-overflow-regression.check.mjs` — BFF overflow regression test

## Verified in this session (actual evidence)

- Frontend `apps/web`: `npm run build`, `npm run lint`, `npm run typecheck` all pass; `npm test` **15/15 passed**; `npm run test:regression` **5/5 passed**; BFF overflow/cancellation edge case fixed so reader overflow → 413 not 503 (`apps/web/src/app/api/backend/[...path]/route.ts:20`).
- CDP harness `tests/e2/cdp-audit.test.mjs`: **2/2 passed** on Chrome headless (harness self-validation only). `cdp-audit.mjs` fixed: `deferred()` now captures `reject`; `Fetch.requestPaused` wraps sends in try/catch.
- API `apps/api` + `tests/PostgresSmoke`, `tests/EmailAdapterSmoke`, `tests/MediaStorageSmoke`: `dotnet build --no-restore` pass, 0 warnings/0 errors.
- EF migration `AddFeaturedOrderAndHeroFields` generated via `dotnet ef migrations add` without DB connection or apply.
- `EmailAdapterSmoke` **10/10**, `MediaStorageSmoke` **17/17**, `safety.test.mjs` **4/4**, security runner vs real Testing API **3 passed / 4 not run (DB-dependent)**.
- Browser CDP audit on live app: **105 results** (3 locales × 7 routes × 5 widths), **0 horizontal overflows, 0 blocked external requests**; **87 console errors** all 503s from BFF API calls (API has no PostgreSQL — environment limitation).
- Missing provider credentials (Turnstile secret, email/SMS) are launch blockers; local/test adapters are Development/Testing-only and production fail-closed.
- `PUBLIC_SITE_URL` not configured — sitemap/feed return 503 until set.

## Blockers (documented, not resolved)

- PostgreSQL: BLOCKED. Docker Desktop cannot start ("Docker Desktop is unable to start"); no PostgreSQL binaries (`initdb`/`pg_ctl`/`psql`/`pg_dump` absent); old data directory access-denied and deliberately untouched; EDB binary page HTTP 403 from this host. Per owner instruction, migration application, backup/restore and DB-backed security/E2E tests are deferred to the final stage using only a NEW isolated test database; never existing/production data.
- DB-backed journeys NOT RUN: MFA two-session/TOTP regression, CMS publish/unpublish, comment CAPTCHA/replay/moderation, notification outbox/newsletter/contact, resource download authorization, full E2E security.

## Resume sequence

1. Re-verify `apps/web` (`npm run build`, `lint`, `typecheck`, `test`, `test:regression`) and `apps/api` (`dotnet build --no-restore`) against the final tree after any further edits.
2. Finish and verify incomplete B4–B7 / C2–C7 / D1–D4 work; reconcile frontend/backend DTOs and session/CSRF/cookie flow; keep mocked providers restricted to Development/Testing, production fail-closed.
3. Obtain a runnable isolated PostgreSQL (Docker Desktop fixed, or new install), then run: `tests/PostgresSmoke` migration smoke, the full `tests/security-runner/run.mjs` DB-backed journeys, and CMS/identity/newsletter/contact/resource integration tests against a NEW empty `personalbranding_test` database. Never point at existing/production data.
4. Run full browser/RTL-LTR/responsive QA (CDP harness against the built frontend at 320/390/768/1024/1440), WCAG/Lighthouse/SEO diagnostics, backup/restore documentation, then `docs/RELEASE_READINESS.md` and the Persian release-readiness report.
5. End with an owner review packet; public launch, real messaging and production operations remain separately authorized.

## Boundaries (unchanged)

No public deployment, push, automatic commit, production migration/data change, real email/SMS, paid service, secrets modification, or unreviewed professional-content publication without separate owner authorization.
