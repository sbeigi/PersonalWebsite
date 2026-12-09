# F0-R — وضعیت آمادگی مهندسی — ۲۰۲۶-۱۲-۰۹

این ثبت F0-R روی HEAD اولیه `ed8525280a14441ec4758de22dec88163534e644` است؛ هیچ commit یا push انجام نشده. F0-R فقط زیرساخت و شواهد محلی را ثبت می‌کند و تأیید انتشار نیست. اجرای F1 تا ممیزی مستقل ممنوع است.

| حوزه | وضعیت F0-R | شاهد |
| --- | --- | --- |
| امنیت وابستگی | محلی تأیید شد | audit اولیه: یک Critical، دو High و یک Low فقط در زنجیره dev؛ `cross-spawn` از 7.0.6 به 7.1.2 و `minimatch` از 11.0.9 به 11.0.12 به‌روزرسانی شدند. پس از `npm ci`، هر دو audit صفر یافته. |
| Frontend | محلی تأیید شد | build/lint/typecheck موفق؛ ۲۲ تست و ۵ regression موفق؛ tsx دقیق 4.23.15. |
| Backend و migrations | محلی تأیید شد | API و FullStackSmoke build با ۰ warning/error؛ PostgreSQL 17 ایزوله، ۸ migration، ۲۲ جدول، readiness 200. |
| Compose و cookie | محلی تأیید شد | migration پیش‌فرض خاموش و opt-in؛ Development لوپ‌بک HTTP فقط با config محلی؛ Production secure/HTTPS بدون تغییر. |
| Full-stack | محلی تأیید شد | صفحه مقاله منتشرشده SSR و reader-authenticated journey از BFF تا PostgreSQL، شامل CSRF/session/profile/logout: ۱۵/۱۵ assertion. |
| GitHub Actions | اجرای جدید در انتظار | run `48325284557` برای baseline به‌طور مستقل موفق تأیید شد؛ workflow اصلاح‌شده parse شده ولی به علت ممنوعیت push هنوز روی GitHub ندویده است. |
| Release readiness | باز | backup/restore، security acceptance گسترده، accessibility/performance/SEO و فازهای B–E خارج از F0-R؛ هیچ release یا deployment مجاز نیست. |

## منع عبور

F0-R در انتظار ممیزی مستقل است. نتیجه تاریخی GitHub run شاهد اجرای تغییرات فعلی محسوب نمی‌شود. F0 یا F1 را Done اعلام نکنید تا CI جدید و ممیزی مستقل ثبت شوند.

---
# Historical readiness snapshot (2026-11-22; superseded by F0 above)

This is not a release candidate. The owner authorized local implementation and testing, not public launch. The paragraph below records historical HEAD `0f9b191`; see the F0 checkpoint above for current repository state.

| Area | Current state | Evidence or gap |
| --- | --- | --- |
| Frontend foundation | Verified against final tree | `npm run build`, `npm run lint`, `npm run typecheck` all pass; `npm test` **15/15 passed**; `npm run test:regression` **5/5 passed** (locale routing, RTL/LTR, dark cookie, noindex-empty states, RSS/sitemap/robots, BFF CSRF/origin/If-Match, 1 MiB JSON / 26 MiB media caps, chunked oversize â†’ 413). `npm run format:check` has pre-existing drift across 50 files (not a reported gate). |
| BFF body-limit fix | Fixed | `reader.cancel()` rejection during overflow swallowed so overflow returns HTTP 413, not 503. Covered by existing E2E test AND new regression test `apps/web/tests/bff-overflow-regression.check.mjs` (cancel succeeds, cancel rejects, under-limit body, declared-length overflow, no body). |
| CDP harness | Revalidated | `tests/e2/cdp-audit.test.mjs` **2/2 passed** on Chrome headless (harness self-validation only, not application browser QA). `cdp-audit.mjs` fixed: `deferred()` now captures `reject`; `Fetch.requestPaused` error handling added. |
| Browser audit on live app | Verified | **105 results** (3 locales fa/en/tr Ã— 7 routes Ã— 5 widths 320/390/768/1024/1440), **0 horizontal overflows**, **0 blocked external requests**. **87 console errors**, all 503s from BFF API calls (API has no PostgreSQL â€” environment limitation, not a frontend defect). Keyboard focus verified on all pages. |
| API and database build | Verified | `dotnet build --no-restore` for `PersonalBranding.Api`, `PostgresSmoke`, `EmailAdapterSmoke`, `MediaStorageSmoke`: all pass, 0 warnings, 0 errors. EF pending-model check clean; migrations generated but NOT applied to PostgreSQL. |
| API smoke suites | Verified (no DB) | `EmailAdapterSmoke` **10/10** (in-process fake HTTP, no network). `MediaStorageSmoke` **17/17** (validation, hashes, traversal, scanner seam). No DB, no real delivery. |
| Security runner self-test | Verified | `tests/security-runner/safety.test.mjs` **4/4 passed**. |
| Security runner vs real API (no DB) | Verified subset | **3 passed, 0 failed, 4 not run**: anonymous `/auth/me` denied, anonymous `/admin/comments` denied, missing CSRF rejected. DB-dependent journeys NOT RUN. |
| CMS / published content | Not release-verified | Code exists and builds; publication workflow, public API, editing, invalidation not executed against a database. |
| Identity / moderation / CAPTCHA | Not release-verified | Code exists and builds; MFA two-session/TOTP regression, CAPTCHA replay, moderation, anonymous/CSRF denial (partial) not DB-verified. MFA secret-exposure fix is code-level only. |
| Notifications, newsletter, contact | Not release-verified | Outbox, local test sink, consent flows exist and build; `LocalTestOutboxWorker`/`ContactRetentionWorker` present; delivery not DB/executed. Real email/SMS disabled (`EnableRealEmailDelivery=false`, `EnableLocalTestSink=false`). |
| PostgreSQL / migrations | BLOCKED | Docker Desktop cannot start; no PostgreSQL binaries installed; old data dir access-denied and untouched; EDB page HTTP 403. Migration application, backup/restore, DB-backed tests deferred to final stage using a NEW isolated test database only. |
| Browser / a11y / perf / SEO | Partially run | CDP responsive audit done (0 overflows). WCAG 2.2 AA, Lighthouse, production SEO not yet run. |
| Release validation / acceptance | Not started | E1â€“E4 outstanding. No public launch authorized. |

Do not treat a successful foundation build, lint, typecheck or test as proof of production security or application readiness.
