# بستهٔ تحویل فاز ۳ — کاندید محلی برای بازبینی — ۱۵ دسامبر ۲۰۲۶

## نسخه و وضعیت

- مبنای `main` و `origin/main`: `b31b217f5273ad29cf5e7cb933e03c00a4a10e4b`.
- [GitHub Validate #49402059115](https://github.com/sbeigi/PersonalWebsite/actions/runs/49402059115): هر دو job روی همین SHA موفق‌اند، شامل migration و persistence PostgreSQL 17، FullStack و CMS/MFA/SSR.
- تغییر محلی کاندید در سه فایل وب: fallback محلی Home در قطعی API و metadata امن، نام accessible از متن هویت، و regression سه‌زبانه. build/lint/typecheck، تست وب ۳۳/۳۳ و regression ۵/۵ گذشتند.
- درخت کار اصلی تغییرات محلی دارد؛ commit، push و deploy انجام نشده‌اند. CI بالا فقط روی SHA مبنا اجرا شده است.
- وضعیت: مناسب بازبینی محلی مالک؛ **انتشار عمومی و ارسال واقعی مجاز نیست**.

## اجرای محلی

برای ابزار و وضعیت واقعی PostgreSQL، به [راهنمای عملیات](OPERATIONS.md) رجوع کنید. خلاصهٔ اجرای Compose در PowerShell از ریشهٔ مخزن:

```powershell
$env:LOCAL_DB_PASSWORD = '<رمز یک‌بارمصرف محلی>'
$env:LOCAL_SUBNET = '172.31.214.0/24' # ابتدا تداخل شبکه را بررسی و در صورت نیاز عوض کنید
$env:LOCAL_WEB_IP = '172.31.214.10'
$env:LOCAL_API_IP = '172.31.214.20'
wsl.exe -e sh -lc "cd /mnt/s/Projects/PersonalWebsite && LOCAL_DB_PASSWORD='$env:LOCAL_DB_PASSWORD' LOCAL_SUBNET='$env:LOCAL_SUBNET' LOCAL_WEB_IP='$env:LOCAL_WEB_IP' LOCAL_API_IP='$env:LOCAL_API_IP' DATABASE_MIGRATE_ON_STARTUP=true docker compose -p personalwebsite-local up --build -d"
```

فقط برای پایگاه تازه از `DATABASE_MIGRATE_ON_STARTUP=true` استفاده کنید. آدرس‌ها loopback هستند: وب `http://127.0.0.1:3187`، API health `http://127.0.0.1:5187/health/ready`، PostgreSQL پورت `54329`. توقف معمولی با `docker compose ... down` volumeها را نگه می‌دارد؛ `down -v` اجرا نکنید. برنامهٔ دستورهای کامل، backup/restore و rollback در `OPERATIONS.md` است.

## جریان‌های تأییدشده

- CI پوش‌شده روی SHA بالا: هر دو job سبز؛ FullStack، PostgreSQL و CMS/MFA/SSR.
- API محلی در Testing: `security-runner` ۶/۶؛ contact inbox فقط با دادهٔ ساختگی و حالت `inbox-only`.
- backup/restore روی پایگاه و رسانه و کلید ساختگی: مقالهٔ منتشرشده، PDF ۳۵ بایتی، SSR و اعتبار نشست پس از بازیابی key ring تأیید شدند.
- مرورگر Chrome 158: ۱۳۵ اندازه‌گیری در پنج عرض بدون overflow افقی؛ ۱۰ حالت axe بدون violation پس از اصلاح. این ممیزی به API fixture وصل نبود و جایگزین تأیید مرورگر روی محتوای منتشرشده نیست.
- یک فایل Data Protection ساختگی از runner در `C:\Users\Siavash\AppData\Local\Temp\personalwebsite-phase3-ci\keys` باقی مانده است؛ پاک‌سازی بازگشتی آن توسط سیاست اجرا رد شد و با روش دیگری تکرار نشد. فایل Production نیست.

## بازمانده و بازبینی مالک

1. ممیزی مرورگر Home/About/مقاله/پروژه/منبع/فرم/Admin روی محتوای منتشرشدهٔ fixture در اجرای جاری به علت رد سیاست راه‌اندازی frontend متصل به API انجام نشد.
2. سنجش کامل contrast و Lighthouse اجرا نشد؛ رنگ در Home فارسی روشن/تیره و Admin ترکی به بررسی دستی نیاز دارد؛ reduced-motion فقط از روی CSS دیده شد.
3. provider و کلید Production برای CAPTCHA/email/SMS، حفاظت certificate-based برای کلیدها، تأیید متن/ترجمه و مجوز ادعاهای عمومی و تصمیم انتشار خارج از این اجرا هستند. ایمیل/SMS واقعی ارسال نشد.
4. Docker یک توقف سراسری ناخواسته برای همهٔ کانتینرهای فعال را گزارش کرد؛ منابع فاز ۳ دوباره فقط با نام دقیق پروژهٔ خودمان اجرا و سپس پاک شدند. جزئیات در runbook ثبت است.

## فایل‌های تغییریافته

- وب: `apps/web/src/app/[locale]/page.tsx`, `apps/web/src/components/site-shell.tsx`, `apps/web/tests/http-smoke.test.mjs`.
- عملیات: `docs/OPERATIONS.md`.
- گزارش: `docs/EXECUTION_STATUS.md`, `docs/RELEASE_READINESS.md`, `docs/RELEASE_READINESS_FA.md`, `docs/HANDOFF.md`.

---

## F1 handoff

The active working tree is based on `b93cc612504e0526c7dc5158769daf976e4cb605`. Review the current [acceptance matrix](F1_ACCEPTANCE_REPORT.md), [API contract](API_CONTRACTS.md) and [fixture instructions](testing/README.md) before relying on older checkpoints. The full-stack CI lane requires a real Next.js process with the API origin and the seeded MFA/legacy fixtures. The local execution policy rejected the direct Next.js launch for that configuration. Current evidence distinguishes fixture web tests, real API tests, and unexecuted live-stack checks. Stop scope at F1.

# F0-R handoff — 2026-12-09

## F0-R2 correction checkpoint — 2026-12-09

Baseline audit: `58642d4dd94323659a8e236043b6793ae3456adc`. CI starts Next.js with `npm --prefix apps/web run start` while the test runner remains repository-root relative. `FullStackSmoke` requires explicit test-mode opt-in, exact database `personalbranding_test`, pooling disabled, and either loopback or exact remote-host approval. The HTTP runner requires an explicit allowlist of loopback test origins. Database-target and endpoint-safety regressions were added. `EXECUTION_STATUS.md` and this handoff were repaired as UTF-8 while retaining their historical sections. Focused validation passed: FullStackSmoke build (0 warnings/errors), safety tests **11/11**, Node syntax check, workflow YAML parse and `git diff --check`. Safety tests used `--validate-only` and did not connect to a database. See `docs/testing/README.md` for safe local setup.

Baseline واقعی هنگام شروع: `ed8525280a14441ec4758de22dec88163534e644` روی `main` و درخت پاک. تغییرات محلی هنوز commit/push نشده‌اند. فقط F0-R اجرا شد؛ F1 شروع نشده و این بسته برای ممیزی مستقل متوقف است.

## فایل‌های تغییرکرده

- `.github/workflows/validate.yml` — audit وابستگی production در هر دو job و integration واقعی PostgreSQL 17 → API → Next.js BFF؛ تست‌های قبلی حفظ شدند.
- `apps/api/Program.cs` — پشتیبانی محدود Development برای health probe محلی و IPv4-mapped proxy IP.
- `compose.yaml` — نگاشت migration opt-in با پیش‌فرض خاموش و cookie HTTP محلی فقط برای Development.
- `apps/web/package.json`, `apps/web/package-lock.json` — tsx دقیق `4.23.15` و executable محلی regression؛ به‌روزرسانی سازگار `cross-spawn` و `minimatch`.
- `tests/FullStackSmoke/FullStackSmoke.csproj`, `tests/FullStackSmoke/Program.cs`, `tests/full-stack-integration.mjs` — fixture و ۱۵ بررسی end-to-end با API/DB واقعی.
- ۲۸۰ حذف staged از index فقط زیر `tests/{PostgresSmoke,EmailAdapterSmoke,MediaStorageSmoke}/{bin,obj}`؛ فایل‌های محلی حفظ شده‌اند.
- `docs/EXECUTION_STATUS.md`, `docs/HANDOFF.md`, `docs/RELEASE_READINESS.md`, `apps/api/README.md` — وضعیت و دستور اجرا.

## نتایج

- `npm ci`, build/lint/typecheck، `npm test` ۲۲/۲۲، regression ۵/۵ و هر دو audit: موفق؛ audit نهایی صفر یافته.
- API و FullStackSmoke build: موفق، هرکدام ۰ warning/۰ error. Node syntax، YAML parse و diff check موفق.
- PostgreSQL 17 Compose volumeهای ایزوله: healthy، ۸ migration، ۲۲ جدول؛ liveness/readiness و Web پاسخ ۲۰۰.
- مسیر واقعی صفحه مقاله منتشرشده SSR، login، CSRF/cookie، profile update و logout از BFF: ۱۵/۱۵ assertion موفق.
- GitHub Actions `48325284557`: شاهد تاریخی مستقل موفق روی baseline `ed852528…`؛ run جدیدی برای تغییرات فعلی وجود ندارد.
- ورودی خصوصی: `docs/inputs/Resume_FA.pdf` و appsettings فقط با نام inventory شدند؛ محتوا چاپ نشد. در اسکن قبلی فایل‌های tracked env/key یافت نشدند.

## شروع محلی دقیق

در PowerShell از ریشه `S:\Projects\PersonalWebsite`:

```powershell
wsl.exe -d Ubuntu -u root -- bash -lc "cd /mnt/s/Projects/PersonalWebsite && LOCAL_DB_PASSWORD='replace-with-a-local-only-password' DATABASE_MIGRATE_ON_STARTUP=true ALLOW_INSECURE_LOOPBACK_COOKIES=true docker compose -p personalwebsite-f0r-audit up --build -d"
wsl.exe -d Ubuntu -u root -- bash -lc "docker compose -p personalwebsite-f0r-audit -f /mnt/s/Projects/PersonalWebsite/compose.yaml ps"
```

وب: `http://127.0.0.1:3187`; API: `http://127.0.0.1:5187/health/live` و `/health/ready`; PostgreSQL: فقط loopback روی پورت `54329`. برای اجرای بعدی بدون مهاجرت خودکار، متغیر `DATABASE_MIGRATE_ON_STARTUP=true` را حذف کنید؛ مقدار پیش‌فرض false است. توقف بدون حذف داده‌ها:

```powershell
wsl.exe -d Ubuntu -u root -- bash -lc "docker compose -p personalwebsite-f0r-audit -f /mnt/s/Projects/PersonalWebsite/compose.yaml down"
```

از `down --volumes` استفاده نکنید. رمز DB باید محلی و یکتا باشد. cookie غیر Secure فقط برای HTTP لوپ‌بک در Development است؛ Production همچنان Secure/HTTPS اجباری دارد. از DB یا پورت `CinemaTicket` استفاده نکنید.

## توقف و ادامه

مانع فعلی: CI اصلاح‌شده هنوز push/run نشده؛ این مرحله عمداً push نمی‌کند. منتظر ممیزی مستقل F0-R بمانید؛ F1 شروع نشود. هیچ email/SMS واقعی، production DB، commit یا deployment استفاده نشده است.

---
# Historical handoff snapshot — 2026-11-22 (superseded by F0 above)

## Current continuation — 2026-11-29

Latest stage 2 checkpoint: content body is kept as untrusted text so generic type syntax survives, with safe frontend rendering for headings, lists, quotes, tables and basic C# highlighting. A fresh WSL PostgreSQL 19 database passed eight migrations and the security runner 6/6 with a body-preservation assertion. Web build/lint/typecheck and 22 HTTP tests passed. See the newest stage 2 section of `EXECUTION_STATUS.md` for remaining implementation and the browser launch policy rejection. Stage 2 remains in progress.

Docker Engine inside WSL Ubuntu is available through `wsl.exe -d Ubuntu -u root -- docker`. An isolated PostgreSQL 19 container was started and stopped. All 8 migrations passed, the corrected security runner passed 6/6, and threaded pagination passed against the real API. See the latest WSL section in `EXECUTION_STATUS.md`. The content translation creation bug was fixed. B4–B7 remain incomplete for the reasons recorded there.

The current branch is `main` at `c5faabd`, with uncommitted application and documentation changes. See the top of `EXECUTION_STATUS.md` and `git status --short` for B4–B7 work and preservation state. Continue the remaining structured article/SEO and account flows listed there. Verify public comment pagination, resource downloads, moderation and Identity against a fresh isolated PostgreSQL database at the documented test stage. Run a populated local browser audit when the tool permits starting the web server with a local API fixture. Docker daemon was unavailable and the tool rejected the explicit local API_BASE_URL launch with `blocked by policy`. The snapshot below is historical.

Branch `main`, HEAD `0f9b191` (`Codex finished - switch to kilo code`); **working tree NOT clean**. No commits, pushes, deployments, real messages, secrets or production data changes have been made. All existing work preserved.

## Repository and preservation

Tracked generated `tests/*/bin` and `obj` artifacts are committed and must not be deleted or reset. Prior A3.3 preview ownership (docs/previews/A3.3/*) is preserved and not overwritten. Read root `AGENTS.md`, `docs/PROJECT_PLAN.md` Â§15, `docs/DESIGN.md` current authority, `docs/AUTONOMOUS_EXECUTION.md`, `docs/EXECUTION_STATUS.md`, `docs/API_CONTRACTS.md` and this file before resuming. Never treat an old tracker row as proof of completion.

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

- Frontend `apps/web`: `npm run build`, `npm run lint`, `npm run typecheck` all pass; `npm test` **15/15 passed**; `npm run test:regression` **5/5 passed**; BFF overflow/cancellation edge case fixed so reader overflow â†’ 413 not 503 (`apps/web/src/app/api/backend/[...path]/route.ts:20`).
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
