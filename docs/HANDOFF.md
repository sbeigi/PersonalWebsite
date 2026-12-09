# F0-R handoff â€” 2026-12-09

Baseline ÙˆØ§Ù‚Ø¹ÛŒ Ù‡Ù†Ú¯Ø§Ù… Ø´Ø±ÙˆØ¹: `ed8525280a14441ec4758de22dec88163534e644` Ø±ÙˆÛŒ `main` Ùˆ Ø¯Ø±Ø®Øª Ù¾Ø§Ú©. ØªØºÛŒÛŒØ±Ø§Øª Ù…Ø­Ù„ÛŒ Ù‡Ù†ÙˆØ² commit/push Ù†Ø´Ø¯Ù‡â€ŒØ§Ù†Ø¯. ÙÙ‚Ø· F0-R Ø§Ø¬Ø±Ø§ Ø´Ø¯Ø› F1 Ø´Ø±ÙˆØ¹ Ù†Ø´Ø¯Ù‡ Ùˆ Ø§ÛŒÙ† Ø¨Ø³ØªÙ‡ Ø¨Ø±Ø§ÛŒ Ù…Ù…ÛŒØ²ÛŒ Ù…Ø³ØªÙ‚Ù„ Ù…ØªÙˆÙ‚Ù Ø§Ø³Øª.

## ÙØ§ÛŒÙ„â€ŒÙ‡Ø§ÛŒ ØªØºÛŒÛŒØ±Ú©Ø±Ø¯Ù‡

- `.github/workflows/validate.yml` â€” audit ÙˆØ§Ø¨Ø³ØªÚ¯ÛŒ production Ø¯Ø± Ù‡Ø± Ø¯Ùˆ job Ùˆ integration ÙˆØ§Ù‚Ø¹ÛŒ PostgreSQL 17 â†’ API â†’ Next.js BFFØ› ØªØ³Øªâ€ŒÙ‡Ø§ÛŒ Ù‚Ø¨Ù„ÛŒ Ø­ÙØ¸ Ø´Ø¯Ù†Ø¯.
- `apps/api/Program.cs` â€” Ù¾Ø´ØªÛŒØ¨Ø§Ù†ÛŒ Ù…Ø­Ø¯ÙˆØ¯ Development Ø¨Ø±Ø§ÛŒ health probe Ù…Ø­Ù„ÛŒ Ùˆ IPv4-mapped proxy IP.
- `compose.yaml` â€” Ù†Ú¯Ø§Ø´Øª migration opt-in Ø¨Ø§ Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Ø®Ø§Ù…ÙˆØ´ Ùˆ cookie HTTP Ù…Ø­Ù„ÛŒ ÙÙ‚Ø· Ø¨Ø±Ø§ÛŒ Development.
- `apps/web/package.json`, `apps/web/package-lock.json` â€” tsx Ø¯Ù‚ÛŒÙ‚ `4.23.15` Ùˆ executable Ù…Ø­Ù„ÛŒ regressionØ› Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø³Ø§Ø²Ú¯Ø§Ø± `cross-spawn` Ùˆ `minimatch`.
- `tests/FullStackSmoke/FullStackSmoke.csproj`, `tests/FullStackSmoke/Program.cs`, `tests/full-stack-integration.mjs` â€” fixture Ùˆ Û±Ûµ Ø¨Ø±Ø±Ø³ÛŒ end-to-end Ø¨Ø§ API/DB ÙˆØ§Ù‚Ø¹ÛŒ.
- Û²Û¸Û° Ø­Ø°Ù staged Ø§Ø² index ÙÙ‚Ø· Ø²ÛŒØ± `tests/{PostgresSmoke,EmailAdapterSmoke,MediaStorageSmoke}/{bin,obj}`Ø› ÙØ§ÛŒÙ„â€ŒÙ‡Ø§ÛŒ Ù…Ø­Ù„ÛŒ Ø­ÙØ¸ Ø´Ø¯Ù‡â€ŒØ§Ù†Ø¯.
- `docs/EXECUTION_STATUS.md`, `docs/HANDOFF.md`, `docs/RELEASE_READINESS.md`, `apps/api/README.md` â€” ÙˆØ¶Ø¹ÛŒØª Ùˆ Ø¯Ø³ØªÙˆØ± Ø§Ø¬Ø±Ø§.

## Ù†ØªØ§ÛŒØ¬

- `npm ci`, build/lint/typecheckØŒ `npm test` Û²Û²/Û²Û²ØŒ regression Ûµ/Ûµ Ùˆ Ù‡Ø± Ø¯Ùˆ audit: Ù…ÙˆÙÙ‚Ø› audit Ù†Ù‡Ø§ÛŒÛŒ ØµÙØ± ÛŒØ§ÙØªÙ‡.
- API Ùˆ FullStackSmoke build: Ù…ÙˆÙÙ‚ØŒ Ù‡Ø±Ú©Ø¯Ø§Ù… Û° warning/Û° error. Node syntaxØŒ YAML parse Ùˆ diff check Ù…ÙˆÙÙ‚.
- PostgreSQL 17 Compose volumeÙ‡Ø§ÛŒ Ø§ÛŒØ²ÙˆÙ„Ù‡: healthyØŒ Û¸ migrationØŒ Û²Û² Ø¬Ø¯ÙˆÙ„Ø› liveness/readiness Ùˆ Web Ù¾Ø§Ø³Ø® Û²Û°Û°.
- Ù…Ø³ÛŒØ± ÙˆØ§Ù‚Ø¹ÛŒ ØµÙØ­Ù‡ Ù…Ù‚Ø§Ù„Ù‡ Ù…Ù†ØªØ´Ø±Ø´Ø¯Ù‡ SSRØŒ loginØŒ CSRF/cookieØŒ profile update Ùˆ logout Ø§Ø² BFF: Û±Ûµ/Û±Ûµ assertion Ù…ÙˆÙÙ‚.
- GitHub Actions `48325284557`: Ø´Ø§Ù‡Ø¯ ØªØ§Ø±ÛŒØ®ÛŒ Ù…Ø³ØªÙ‚Ù„ Ù…ÙˆÙÙ‚ Ø±ÙˆÛŒ baseline `ed852528â€¦`Ø› run Ø¬Ø¯ÛŒØ¯ÛŒ Ø¨Ø±Ø§ÛŒ ØªØºÛŒÛŒØ±Ø§Øª ÙØ¹Ù„ÛŒ ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯.
- ÙˆØ±ÙˆØ¯ÛŒ Ø®ØµÙˆØµÛŒ: `docs/inputs/Resume_FA.pdf` Ùˆ appsettings ÙÙ‚Ø· Ø¨Ø§ Ù†Ø§Ù… inventory Ø´Ø¯Ù†Ø¯Ø› Ù…Ø­ØªÙˆØ§ Ú†Ø§Ù¾ Ù†Ø´Ø¯. Ø¯Ø± Ø§Ø³Ú©Ù† Ù‚Ø¨Ù„ÛŒ ÙØ§ÛŒÙ„â€ŒÙ‡Ø§ÛŒ tracked env/key ÛŒØ§ÙØª Ù†Ø´Ø¯Ù†Ø¯.

## Ø´Ø±ÙˆØ¹ Ù…Ø­Ù„ÛŒ Ø¯Ù‚ÛŒÙ‚

Ø¯Ø± PowerShell Ø§Ø² Ø±ÛŒØ´Ù‡ `S:\Projects\PersonalWebsite`:

```powershell
wsl.exe -d Ubuntu -u root -- bash -lc "cd /mnt/s/Projects/PersonalWebsite && LOCAL_DB_PASSWORD='replace-with-a-local-only-password' DATABASE_MIGRATE_ON_STARTUP=true ALLOW_INSECURE_LOOPBACK_COOKIES=true docker compose -p personalwebsite-f0r-audit up --build -d"
wsl.exe -d Ubuntu -u root -- bash -lc "docker compose -p personalwebsite-f0r-audit -f /mnt/s/Projects/PersonalWebsite/compose.yaml ps"
```

ÙˆØ¨: `http://127.0.0.1:3187`; API: `http://127.0.0.1:5187/health/live` Ùˆ `/health/ready`; PostgreSQL: ÙÙ‚Ø· loopback Ø±ÙˆÛŒ Ù¾ÙˆØ±Øª `54329`. Ø¨Ø±Ø§ÛŒ Ø§Ø¬Ø±Ø§ÛŒ Ø¨Ø¹Ø¯ÛŒ Ø¨Ø¯ÙˆÙ† Ù…Ù‡Ø§Ø¬Ø±Øª Ø®ÙˆØ¯Ú©Ø§Ø±ØŒ Ù…ØªØºÛŒØ± `DATABASE_MIGRATE_ON_STARTUP=true` Ø±Ø§ Ø­Ø°Ù Ú©Ù†ÛŒØ¯Ø› Ù…Ù‚Ø¯Ø§Ø± Ù¾ÛŒØ´â€ŒÙØ±Ø¶ false Ø§Ø³Øª. ØªÙˆÙ‚Ù Ø¨Ø¯ÙˆÙ† Ø­Ø°Ù Ø¯Ø§Ø¯Ù‡â€ŒÙ‡Ø§:

```powershell
wsl.exe -d Ubuntu -u root -- bash -lc "docker compose -p personalwebsite-f0r-audit -f /mnt/s/Projects/PersonalWebsite/compose.yaml down"
```

Ø§Ø² `down --volumes` Ø§Ø³ØªÙØ§Ø¯Ù‡ Ù†Ú©Ù†ÛŒØ¯. Ø±Ù…Ø² DB Ø¨Ø§ÛŒØ¯ Ù…Ø­Ù„ÛŒ Ùˆ ÛŒÚ©ØªØ§ Ø¨Ø§Ø´Ø¯. cookie ØºÛŒØ± Secure ÙÙ‚Ø· Ø¨Ø±Ø§ÛŒ HTTP Ù„ÙˆÙ¾â€ŒØ¨Ú© Ø¯Ø± Development Ø§Ø³ØªØ› Production Ù‡Ù…Ú†Ù†Ø§Ù† Secure/HTTPS Ø§Ø¬Ø¨Ø§Ø±ÛŒ Ø¯Ø§Ø±Ø¯. Ø§Ø² DB ÛŒØ§ Ù¾ÙˆØ±Øª `CinemaTicket` Ø§Ø³ØªÙØ§Ø¯Ù‡ Ù†Ú©Ù†ÛŒØ¯.

## ØªÙˆÙ‚Ù Ùˆ Ø§Ø¯Ø§Ù…Ù‡

Ù…Ø§Ù†Ø¹ ÙØ¹Ù„ÛŒ: CI Ø§ØµÙ„Ø§Ø­â€ŒØ´Ø¯Ù‡ Ù‡Ù†ÙˆØ² push/run Ù†Ø´Ø¯Ù‡Ø› Ø§ÛŒÙ† Ù…Ø±Ø­Ù„Ù‡ Ø¹Ù…Ø¯Ø§Ù‹ push Ù†Ù…ÛŒâ€ŒÚ©Ù†Ø¯. Ù…Ù†ØªØ¸Ø± Ù…Ù…ÛŒØ²ÛŒ Ù…Ø³ØªÙ‚Ù„ F0-R Ø¨Ù…Ø§Ù†ÛŒØ¯Ø› F1 Ø´Ø±ÙˆØ¹ Ù†Ø´ÙˆØ¯. Ù‡ÛŒÚ† email/SMS ÙˆØ§Ù‚Ø¹ÛŒØŒ production DBØŒ commit ÛŒØ§ deployment Ø§Ø³ØªÙØ§Ø¯Ù‡ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.

---
# Historical handoff snapshot Ã¢â‚¬â€ 2026-11-22 (superseded by F0 above)

## Current continuation Ã¢â‚¬â€ 2026-11-29

Latest stage 2 checkpoint: content body is kept as untrusted text so generic type syntax survives, with safe frontend rendering for headings, lists, quotes, tables and basic C# highlighting. A fresh WSL PostgreSQL 19 database passed eight migrations and the security runner 6/6 with a body-preservation assertion. Web build/lint/typecheck and 22 HTTP tests passed. See the newest stage 2 section of `EXECUTION_STATUS.md` for remaining implementation and the browser launch policy rejection. Stage 2 remains in progress.

Docker Engine inside WSL Ubuntu is available through `wsl.exe -d Ubuntu -u root -- docker`. An isolated PostgreSQL 19 container was started and stopped. All 8 migrations passed, the corrected security runner passed 6/6, and threaded pagination passed against the real API. See the latest WSL section in `EXECUTION_STATUS.md`. The content translation creation bug was fixed. B4Ã¢â‚¬â€œB7 remain incomplete for the reasons recorded there.

The current branch is `main` at `c5faabd`, with uncommitted application and documentation changes. See the top of `EXECUTION_STATUS.md` and `git status --short` for B4Ã¢â‚¬â€œB7 work and preservation state. Continue the remaining structured article/SEO and account flows listed there. Verify public comment pagination, resource downloads, moderation and Identity against a fresh isolated PostgreSQL database at the documented test stage. Run a populated local browser audit when the tool permits starting the web server with a local API fixture. Docker daemon was unavailable and the tool rejected the explicit local API_BASE_URL launch with `blocked by policy`. The snapshot below is historical.

Branch `main`, HEAD `0f9b191` (`Codex finished - switch to kilo code`); **working tree NOT clean**. No commits, pushes, deployments, real messages, secrets or production data changes have been made. All existing work preserved.

## Repository and preservation

Tracked generated `tests/*/bin` and `obj` artifacts are committed and must not be deleted or reset. Prior A3.3 preview ownership (docs/previews/A3.3/*) is preserved and not overwritten. Read root `AGENTS.md`, `docs/PROJECT_PLAN.md` Ã‚Â§15, `docs/DESIGN.md` current authority, `docs/AUTONOMOUS_EXECUTION.md`, `docs/EXECUTION_STATUS.md`, `docs/API_CONTRACTS.md` and this file before resuming. Never treat an old tracker row as proof of completion.

## Modified and untracked files (2026-11-22)

Modified (tracked):
- `apps/web/src/app/api/backend/[...path]/route.ts` Ã¢â‚¬â€ BFF cancellation fix + `readBoundedBody` exported
- `apps/api/Content/ContentItem.cs` Ã¢â‚¬â€ ContentVariant: IsFeatured, ImageAltText, FeaturedOrder, hero action fields
- `apps/api/Infrastructure/AppDbContext.cs` Ã¢â‚¬â€ EF Core configs for new ContentVariant fields
- `apps/api/Content/ContentEndpoints.cs` Ã¢â‚¬â€ ContentWriteRequest, Valid(), Apply(), response projections, IsSafeUrl ordering and validation extended
- `apps/api/Persistence/Migrations/20261122045500_AddFeaturedOrderAndHeroFields.cs` Ã¢â‚¬â€ New migration (no DB connection/apply)
- `apps/api/Persistence/Migrations/20261122045500_AddFeaturedOrderAndHeroFields.Designer.cs` Ã¢â‚¬â€ Migration designer
- `apps/api/Persistence/Migrations/AppDbContextModelSnapshot.cs` Ã¢â‚¬â€ Updated model snapshot
- `apps/web/src/content/api-provider.ts` Ã¢â‚¬â€ ApiPublicItem flat fields: imageAltText, isFeatured, featuredOrder, heroPrimary/SecondaryActionLabel/Href
- `apps/web/src/content/home-provider.ts` Ã¢â‚¬â€ Rewritten: CMS-driven hero, featured filtering, URL validation, unavailable/empty distinction
- `apps/web/src/app/[locale]/page.tsx` Ã¢â‚¬â€ Passes available flag to HomeTemplate
- `apps/web/src/components/home-template.tsx` Ã¢â‚¬â€ available prop, unavailable state, CMS hero/imageAlt
- `apps/web/src/app/sitemap.xml/route.ts` Ã¢â‚¬â€ Rewritten: home only when published, supported routes only, require PUBLIC_SITE_URL, honest 503, noindex preserved
- `apps/web/src/components/admin-content-editor.tsx` Ã¢â‚¬â€ Flat-field DTO alignment, FeaturedOrder input, new CMS fields exposed in admin UI (all 3 locales)
- `docs/EXECUTION_STATUS.md` Ã¢â‚¬â€ updated with new evidence
- `docs/HANDOFF.md` Ã¢â‚¬â€ this file
- `docs/RELEASE_READINESS.md` Ã¢â‚¬â€ updated
- `apps/web/package.json` Ã¢â‚¬â€ added `test:regression` script
- `tests/e2/cdp-audit.mjs` Ã¢â‚¬â€ fixed `deferred()` reject + `Fetch.requestPaused` error handling
- Build artifacts in `tests/*/bin` and `tests/*/obj`

Untracked:
- `docs/RELEASE_READINESS_FA.md` Ã¢â‚¬â€ Persian release-readiness report
- `apps/web/tests/bff-overflow-regression.check.mjs` Ã¢â‚¬â€ BFF overflow regression test

## Verified in this session (actual evidence)

- Frontend `apps/web`: `npm run build`, `npm run lint`, `npm run typecheck` all pass; `npm test` **15/15 passed**; `npm run test:regression` **5/5 passed**; BFF overflow/cancellation edge case fixed so reader overflow Ã¢â€ â€™ 413 not 503 (`apps/web/src/app/api/backend/[...path]/route.ts:20`).
- CDP harness `tests/e2/cdp-audit.test.mjs`: **2/2 passed** on Chrome headless (harness self-validation only). `cdp-audit.mjs` fixed: `deferred()` now captures `reject`; `Fetch.requestPaused` wraps sends in try/catch.
- API `apps/api` + `tests/PostgresSmoke`, `tests/EmailAdapterSmoke`, `tests/MediaStorageSmoke`: `dotnet build --no-restore` pass, 0 warnings/0 errors.
- EF migration `AddFeaturedOrderAndHeroFields` generated via `dotnet ef migrations add` without DB connection or apply.
- `EmailAdapterSmoke` **10/10**, `MediaStorageSmoke` **17/17**, `safety.test.mjs` **4/4**, security runner vs real Testing API **3 passed / 4 not run (DB-dependent)**.
- Browser CDP audit on live app: **105 results** (3 locales Ãƒâ€” 7 routes Ãƒâ€” 5 widths), **0 horizontal overflows, 0 blocked external requests**; **87 console errors** all 503s from BFF API calls (API has no PostgreSQL Ã¢â‚¬â€ environment limitation).
- Missing provider credentials (Turnstile secret, email/SMS) are launch blockers; local/test adapters are Development/Testing-only and production fail-closed.
- `PUBLIC_SITE_URL` not configured Ã¢â‚¬â€ sitemap/feed return 503 until set.

## Blockers (documented, not resolved)

- PostgreSQL: BLOCKED. Docker Desktop cannot start ("Docker Desktop is unable to start"); no PostgreSQL binaries (`initdb`/`pg_ctl`/`psql`/`pg_dump` absent); old data directory access-denied and deliberately untouched; EDB binary page HTTP 403 from this host. Per owner instruction, migration application, backup/restore and DB-backed security/E2E tests are deferred to the final stage using only a NEW isolated test database; never existing/production data.
- DB-backed journeys NOT RUN: MFA two-session/TOTP regression, CMS publish/unpublish, comment CAPTCHA/replay/moderation, notification outbox/newsletter/contact, resource download authorization, full E2E security.

## Resume sequence

1. Re-verify `apps/web` (`npm run build`, `lint`, `typecheck`, `test`, `test:regression`) and `apps/api` (`dotnet build --no-restore`) against the final tree after any further edits.
2. Finish and verify incomplete B4Ã¢â‚¬â€œB7 / C2Ã¢â‚¬â€œC7 / D1Ã¢â‚¬â€œD4 work; reconcile frontend/backend DTOs and session/CSRF/cookie flow; keep mocked providers restricted to Development/Testing, production fail-closed.
3. Obtain a runnable isolated PostgreSQL (Docker Desktop fixed, or new install), then run: `tests/PostgresSmoke` migration smoke, the full `tests/security-runner/run.mjs` DB-backed journeys, and CMS/identity/newsletter/contact/resource integration tests against a NEW empty `personalbranding_test` database. Never point at existing/production data.
4. Run full browser/RTL-LTR/responsive QA (CDP harness against the built frontend at 320/390/768/1024/1440), WCAG/Lighthouse/SEO diagnostics, backup/restore documentation, then `docs/RELEASE_READINESS.md` and the Persian release-readiness report.
5. End with an owner review packet; public launch, real messaging and production operations remain separately authorized.

## Boundaries (unchanged)

No public deployment, push, automatic commit, production migration/data change, real email/SMS, paid service, secrets modification, or unreviewed professional-content publication without separate owner authorization.
