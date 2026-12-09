# F0 engineering baseline — 2026-12-09

Current audit checkpoint: actual local starting HEAD `746c179e5e698aa1074bad741a723dd335fb0dcd` on `main`, clean at inspection. It differs from manager-provided baseline `b0bd253a091aee9c11f356831084dc788e080c89`. No history changes. F0 does not advance feature phases and is not release approval. Local/DB-independent gates passed; PostgreSQL-backed runtime validation remains blocked.

- Root ignore rules and minimal validation workflow added. 280 tracked generated `tests/*/bin` and `tests/*/obj` files remain in Git. `.env`/key scan found no tracked local env or PEM/PFX/key files. Appsettings and `docs/inputs/Resume_FA.pdf` were identified but their contents were not displayed.
- Locally passed: frontend clean install, production build, ESLint, TypeScript, 22/22 web tests, 5/5 regressions; API build (0 warnings/errors); EmailAdapterSmoke (10 assertions); MediaStorageSmoke (17 checks); security runner safety tests 4/4. API liveness: 200; readiness: 503 with intentionally unreachable database. Security runner `--no-db`: 3 passed, 0 failed, 4 not run.
- `npm ci` reported 2 audit advisories (1 low, 1 critical); no automatic audit fix was run. CI workflow is configured but has not run.
- PostgreSQL 17 pulls stalled; PostgresSmoke/migrations remain unrun. Local Next production startup with API_BASE_URL was blocked by tool policy. Populated public page and authenticated Web→BFF→API→DB journey are **not verified**. Independent review is required before F1.

---
# Release readiness — working record

## Historical readiness snapshot (2026-11-22; superseded by F0 above)

This is not a release candidate. The owner authorized local implementation and testing, not public launch. The paragraph below records historical HEAD `0f9b191`; see the F0 checkpoint above for current repository state.

| Area | Current state | Evidence or gap |
| --- | --- | --- |
| Frontend foundation | Verified against final tree | `npm run build`, `npm run lint`, `npm run typecheck` all pass; `npm test` **15/15 passed**; `npm run test:regression` **5/5 passed** (locale routing, RTL/LTR, dark cookie, noindex-empty states, RSS/sitemap/robots, BFF CSRF/origin/If-Match, 1 MiB JSON / 26 MiB media caps, chunked oversize → 413). `npm run format:check` has pre-existing drift across 50 files (not a reported gate). |
| BFF body-limit fix | Fixed | `reader.cancel()` rejection during overflow swallowed so overflow returns HTTP 413, not 503. Covered by existing E2E test AND new regression test `apps/web/tests/bff-overflow-regression.check.mjs` (cancel succeeds, cancel rejects, under-limit body, declared-length overflow, no body). |
| CDP harness | Revalidated | `tests/e2/cdp-audit.test.mjs` **2/2 passed** on Chrome headless (harness self-validation only, not application browser QA). `cdp-audit.mjs` fixed: `deferred()` now captures `reject`; `Fetch.requestPaused` error handling added. |
| Browser audit on live app | Verified | **105 results** (3 locales fa/en/tr × 7 routes × 5 widths 320/390/768/1024/1440), **0 horizontal overflows**, **0 blocked external requests**. **87 console errors**, all 503s from BFF API calls (API has no PostgreSQL — environment limitation, not a frontend defect). Keyboard focus verified on all pages. |
| API and database build | Verified | `dotnet build --no-restore` for `PersonalBranding.Api`, `PostgresSmoke`, `EmailAdapterSmoke`, `MediaStorageSmoke`: all pass, 0 warnings, 0 errors. EF pending-model check clean; migrations generated but NOT applied to PostgreSQL. |
| API smoke suites | Verified (no DB) | `EmailAdapterSmoke` **10/10** (in-process fake HTTP, no network). `MediaStorageSmoke` **17/17** (validation, hashes, traversal, scanner seam). No DB, no real delivery. |
| Security runner self-test | Verified | `tests/security-runner/safety.test.mjs` **4/4 passed**. |
| Security runner vs real API (no DB) | Verified subset | **3 passed, 0 failed, 4 not run**: anonymous `/auth/me` denied, anonymous `/admin/comments` denied, missing CSRF rejected. DB-dependent journeys NOT RUN. |
| CMS / published content | Not release-verified | Code exists and builds; publication workflow, public API, editing, invalidation not executed against a database. |
| Identity / moderation / CAPTCHA | Not release-verified | Code exists and builds; MFA two-session/TOTP regression, CAPTCHA replay, moderation, anonymous/CSRF denial (partial) not DB-verified. MFA secret-exposure fix is code-level only. |
| Notifications, newsletter, contact | Not release-verified | Outbox, local test sink, consent flows exist and build; `LocalTestOutboxWorker`/`ContactRetentionWorker` present; delivery not DB/executed. Real email/SMS disabled (`EnableRealEmailDelivery=false`, `EnableLocalTestSink=false`). |
| PostgreSQL / migrations | BLOCKED | Docker Desktop cannot start; no PostgreSQL binaries installed; old data dir access-denied and untouched; EDB page HTTP 403. Migration application, backup/restore, DB-backed tests deferred to final stage using a NEW isolated test database only. |
| Browser / a11y / perf / SEO | Partially run | CDP responsive audit done (0 overflows). WCAG 2.2 AA, Lighthouse, production SEO not yet run. |
| Release validation / acceptance | Not started | E1–E4 outstanding. No public launch authorized. |

Do not treat a successful foundation build, lint, typecheck or test as proof of production security or application readiness.
