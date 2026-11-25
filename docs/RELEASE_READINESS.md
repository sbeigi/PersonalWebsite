# Release readiness — working record

This is not a release candidate. The owner has authorized local implementation and testing, not public launch. See `docs/EXECUTION_STATUS.md` for the authoritative detailed history and `docs/HANDOFF.md` for continuation. Branch `main`, HEAD `0f9b191`; working tree NOT clean (see Git status in EXECUTION_STATUS.md).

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
