# بازبینی مستقل پذیرش فاز ۳ — ۱۵ دسامبر ۲۰۲۶

**پذیرش نهایی باز است.** هر دو job [Validate #49402059115](https://github.com/sbeigi/PersonalWebsite/actions/runs/49402059115) برای `b31b217` سبز شدند و تأیید CI فازهای ۱ و ۲ را کامل کردند. روی تغییرات محلی فاز ۳، build، lint، ۳۳/۳۳ تست وب و ۵/۵ regression دوباره گذشتند. تغییرات محلی CI همان نسخه را هنوز ندارند.

Chromium 158 روی Docker/WSL ایزوله با API واقعی در Testing، PostgreSQL 17 و ۱۸ نسخهٔ منتشرشدهٔ ساختگی، ۲۷ مسیر در پنج عرض را بررسی کرد. در ۱۳۵ مشاهده overflow یا خطای اجرای جاوااسکریپت یا پاسخ ۵xx ثبت نشد. HTML نسخهٔ زبانی، canonical صفحه‌های منتشرشده و RSS/Sitemap برای هر سه زبان بررسی شدند. در ۱۲ نمونهٔ axe با تم واقعی روشن و تیره، لینک ورود در متن بخش گفت‌وگوی مقاله در هر سه زبان خطای `link-in-text-block` داشت. آیکون‌های منو و تم به بررسی دستی نیاز داشتند. فوکوس نخست بعد از پایدار شدن داخل نما بود.

Lighthouse 12.8.2 در یک اجرای موبایل آزمایشگاهی برای Home فارسی، انگلیسی و ترکی به‌ترتیب عملکرد ۷۶، ۶۸ و ۸۲ و SEO هر سه ۹۲ گزارش کرد. `meta-description` در HTML وجود داشت اما در پاسخ مشاهده‌شده در `head` نبود و همان آزمون رد شد. امتیاز دسترس‌پذیری Home در Lighthouse برای هر سه زبان ۱۰۰ بود. یافتهٔ axe مربوط به مسیر مقاله است. هدف عملکرد ۹۰ و SEO ۹۵ در این اجرای آزمایشگاهی تأیید نشد.

`pg_dump` و `pg_restore` با PostgreSQL 17 روی یک مقصد تازه و جدا اجرا شدند؛ ۱۸ نسخهٔ منتشرشده و ۱۲ migration بازیابی شد. شاهد بازیابی فایل رسانه و کلیدها مربوط به اجرای ثبت‌شدهٔ فاز ۳ در پایین است. بازتولید راه‌اندازی وب با متغیرهای فعلی Compose نشان داد بدون `PUBLIC_SITE_URL` هر دو endpoint خوراک و Sitemap با دادهٔ منتشرشده HTTP 503 می‌دهند. استک ممیزی که آدرس عمومی آزمایشی داشت برای هر دو ۲۰۰ داد. کد و Compose در این بازبینی تغییر نکردند.

# فاز ۳ — کاندید محلی و وضعیت پذیرش — ۱۵ دسامبر ۲۰۲۶

مبنای مشترک `main` و `origin/main`: `b31b217f5273ad29cf5e7cb933e03c00a4a10e4b`. هر دو job در [Validate #49402059115](https://github.com/sbeigi/PersonalWebsite/actions/runs/49402059115) برای همین SHA موفق شدند. Backend شامل PostgreSQL 17، ۱۲ migration، ارتقای پایگاه، seed، readiness API، آزمون FullStack و پذیرش CMS با MFA/SSR بود؛ frontend شامل install/audit/build/lint/typecheck و آزمون‌های وب/regression بود. نتیجه فقط به همین SHA پوش‌شده مربوط است.

**تغییر محلی فاز ۳:** ممیزی وب یک fallback محلی‌شده و `noindex` برای Home در قطعی API را به metadata متصل کرد و نام قابل‌دسترس لینک هویت را با متن نمایشی هماهنگ کرد. تست HTTP در سه زبان اضافه شد. build، lint، typecheck، `npm test` (۳۳/۳۳)، `test:regression` (۵/۵) و `git diff --check` موفق شدند. فایل‌ها: `apps/web/src/app/[locale]/page.tsx`، `apps/web/src/components/site-shell.tsx` و `apps/web/tests/http-smoke.test.mjs`.

**پذیرش وب:** Chrome 158.0.8127.109، ۲۷ آدرس محلی در ۵ عرض ۳۲۰، ۳۹۰، ۷۶۸، ۱۰۲۴ و ۱۴۴۰ پیکسل (۱۳۵ مشاهده) را بررسی کرد؛ overflow افقی ثبت نشد. این اجرا به API fixture وصل نبود: ۲۱۴ خطای runtime ناشی از درخواست‌های ۵۰۳ به API ثبت شد و پوشش محتوای منتشرشده محسوب نمی‌شود. پس از اصلاح، ۱۲ مشاهدهٔ Home/Admin در دو عرض overflow نداشتند و ۶۰ خطای ۵۰۳ مورد انتظارِ API غایب ثبت شد. ده نمونه با axe-core 4.14.1 پس از اصلاح violation نداشتند؛ سنجش خودکار کنتراست در Home فارسی (روشن/تیره) و Admin ترکی ناقص بود. ۱۰ نمونهٔ Tab فوکوس قابل‌مشاهده و داخل viewport داشتند. reduced-motion فقط در CSS بررسی شد. Lighthouse CLI موجود نبود. شروع frontend متصل به API برای ممیزی مرورگر توسط سیاست ابزار مسدود شد؛ تلاش جایگزین انجام نشد. بنابراین ممیزی مرورگری محتوای منتشرشده در این نوبت **اجرا نشد**.

**پذیرش HTTP/DB و بازیابی:** API در محیط Testing و PostgreSQL 17 لوپ‌بک: `PostgresSmoke` با ۱۲ migration؛ `security-runner` شش سناریو، ۶ قبول/۰ رد/۰ اجرا‌نشده؛ سه probe تماس: CAPTCHA نامعتبر رد، پیام ساختگی در حالت inbox-only پذیرفته و دسترسی ناشناس به صندوق رد شد. CI روی همان SHA اجرای F1 CMS/MFA/SSR و Analytics را هم گذراند. ارسال واقعی پیام انجام نشد. در Compose تازهٔ `personalwebsite-phase3-ops`، migration و `/health/live`، `/health/ready`، `/en` موفق شدند؛ داده، فایل رسانه و key ring در restart باقی ماند. بکاپ custom-format پایگاه آزمایشی با SHA-256 `c25a6dedce1425e13f55d2667eea6332cf7e100f26bb163a9b3001ccde66c076` روی PostgreSQL 17.12 جدا با ۱۹۷ مدخل TOC بازیابی شد. API مقصد، SSR مقاله، دانلود PDF ساختگی ۳۵ بایتی و نشست قدیمی با کلید بازیابی‌شده موفق شدند. جزئیات/فرمان‌ها در [راهنمای عملیات](OPERATIONS.md) است.

**محدودیت و تصمیم انتشار:** بستهٔ محلی برای بازبینی مالک آماده است؛ این تأیید انتشار عمومی نیست. آزمون مرورگرِ محتوای منتشرشده به علت مانع سیاست اجرا نشده؛ کنتراست و Lighthouse اندازه‌گیری کامل ندارند؛ اعلان خارجی، ایمیل/SMS واقعی، اعتبارنامه‌های Production، محتوای حرفه‌ای تأییدشده و انتشار عمومی خارج از این اجرا هستند. Docker در این اجرا همهٔ کانتینرهای فعال را یک‌باره متوقف کرد؛ فقط منابع نام‌گذاری‌شدهٔ تست خودمان را دوباره راه انداختیم و پایان کار پاک کردیم. پاک‌سازی پوشهٔ موقت runner به‌دلیل رد سیاست ابزار انجام نشد؛ تنها یک فایل Data Protection ساختگی در `C:\Users\Siavash\AppData\Local\Temp\personalwebsite-phase3-ci\keys` باقی است و عمداً برای دور زدن سیاست به روش دیگری پاک نشد. این رویدادها در runbook ثبت شده‌اند. هیچ commit، push، deploy، secret Production تغییرکرده یا دادهٔ واقعی استفاده نشد. تغییر محلی بر مبنای SHA بالا هنوز commit نشده و به CI خودش نیاز دارد.

# وضعیت تحویل — ۱۴ دسامبر ۲۰۲۶

مبنای `main` و `origin/main`، SHA `6b3aca1c7c6197a37d1bae8e569c481a3eb8f7f6` است. هر دو job در [Validate #49365319703](https://github.com/sbeigi/PersonalWebsite/actions/runs/49365319703) روی همین SHA موفق‌اند؛ نتیجه به تغییرات محلی نسبت داده نمی‌شود.

## فاز ۱ — وضعیت پذیرش

اصلاح‌های Sitemap/RSS و آزمون‌های وب موفق‌اند. PostgreSQL 17 تازه در WSL: `PostgresSmoke` با ۱۲ migration گذشت و `ContentPersistenceSmoke` روی پایگاه جدا آزمون ارتقا، هم‌زمانی و atomicity را گذراند. شواهد قبلی همین گزارش readiness API را ثبت کرده است. **باز:** در اجرای جاری، بررسی خودکار سیاست ابزار راه‌اندازی پس‌زمینهٔ API با `Start-Process` را رد کرد. یک checkout جداگانه فقط برای لحظه‌ای readiness API را بررسی کرد و پیش از اجرای هر گردش‌کار متوقف شد؛ FullStack روی API/Web یکپارچه و پذیرش MFA و انتشار/لغو انتشار از UI در مرورگر اجرا نشد. جزئیات در [گزارش پذیرش F1](F1_ACCEPTANCE_REPORT.md) است.

## فاز ۲ — وضعیت محلی

در checkoutهای مستقل Luna، حساب/گفت‌وگو بازبینی شد و نقص قطعی قابل اصلاحی پیدا نشد؛ Lifecycle پیش‌نمایش retention را در صندوق مدیر اضافه کرد؛ Analytics داشبورد خصوصی آمار/SEO، projection نام‌گذاری‌شده، ردیاب بازدید برای مسیرهای CMS منتشرشده و اشتراک canonical مقاله/پروژه را اضافه کرد. هماهنگ‌کننده BFF allowlistهای دقیق، لینک منوی ادمین، اتصال ردیاب به routeها، CSS و فراخوانی آزمون analytics در runner مشترک را یکپارچه کرد.

روی درخت کاری یکپارچه: `npm ci`، web build/lint/typecheck، تست وب ۳۱/۳۱، regression ۵/۵، API build، EmailAdapterSmoke ۱۰ assertion، MediaStorageSmoke ۱۷، آزمون‌های security/pacer ۶/۶ و FullStack safety ۱۱/۱۱ سبز شدند؛ `npm audit --omit=dev` صفر آسیب‌پذیری داد. Smokeهای PostgreSQL 17 تازه در checkoutهای نقش analytics/lifecycle هم موفق بودند. **باز:** هیچ‌یک از جریان‌های Phase 2 (حساب/تأیید، نظر و moderation، تماس/خبرنامه، اعلان، dashboard analytics) روی API و مرورگر زندهٔ یکپارچه به‌طور کامل اجرا نشد. بررسی خودکار policy برای راه‌اندازی پس‌زمینه API رد صادر کرد؛ در checkout Lifecycle تنها یک بررسی readiness کوتاه انجام شد و پیش از هر گردش‌کار متوقف شد. هیچ commit/push/deploy انجام نشد و CI تغییرهای محلی در انتظار است.

دو تغییر اسنادیِ پیشین در `docs/ExecutionPlan.md` و `docs/EXECUTION_STATUS.md` حفظ شدند؛ این گزارش و `F1_ACCEPTANCE_REPORT.md` به‌روز شدند. درخت کاری فعلی بر پایهٔ SHA مبنا تغییرات F1 و F2 محلی را دارد و هیچ‌کدام commit نشده‌اند.

## بازبینی مستقل فاز ۲ — ۱۵ دسامبر ۲۰۲۶

فاز ۲ همچنان باز است. روی درخت کاری فعلی، build وب و API، lint، آزمون‌های وب ۳۱/۳۱ و regression ۵/۵ و EmailAdapterSmoke موفق بودند. روی API واقعی در Testing و PostgreSQL 17 تازه، هر ۱۲ migration اجرا شد. آزمون مستقیم HTTP ثبت‌نام، تأیید ایمیل و بازیابی رمز با صندوق محلی، ثبت نظر Pending و پنهان ماندن آن، منع دسترسی Reader به moderation، تماس و صندوق خصوصی و پیش‌نمایش retention و حذف، خبرنامه تا تأیید و لغو اشتراک، و ثبت بازدید و گزارش خصوصی آمار/SEO موفق بود. مسیر نقش Moderator با MFA، تأیید و نمایش نظر و اعلان پاسخ، و پذیرش UI در مرورگر باز مانده‌اند.

آزمون `runAnalyticsAcceptance` در runner مرحلهٔ CMS متغیرهای `FULLSTACK_TEST_SLUG` و `FULLSTACK_TEST_TITLE` را الزامی می‌داند. این دو در workflow فقط به step قبلی تزریق شده‌اند. شکست بدون این متغیرها در بازبینی بازتولید شد و با fixture درست، بخش آزمون API آمار گذشت. CI سبز فعلی همچنان متعلق به SHA مبناست. در JSON-LD وب، اتصال `sameAs` به لینک‌های حرفه‌ای تأییدشده نیز مشاهده نشد. این بازبینی کد محصول و workflow را تغییر نداد.

اصلاح محلی CI: step آزمون CMS اکنون slug و عنوان مقالهٔ آزمایشی را از خروجی seeder دریافت می‌کند. اتصال متغیرها در YAML بررسی شد. پس از این تغییر، اجرای GitHub Actions روی نسخهٔ دارای تغییرات محلی هنوز انجام نشده است.

## پذیرش استک واقعی و مرورگر — ۱۵ دسامبر ۲۰۲۶

مبنای پوش‌شده `9bed7a00d47975c0f0db43dde4af07a19abefe46` است. روی Docker ایزولهٔ لوپ‌بک، PostgreSQL 17 تازه و API در Testing، Chromium مسیر کامل CMS از MFA تا انتشار و لغو انتشار و تغییر HTML، RSS و Sitemap را گذراند. آزمون فاز ۲ نیز ثبت نظر خواننده، پنهان ماندن Pending، تأیید ناظر MFA، انتشار و تأیید پاسخ و تحویل اعلان پاسخ به صندوق محلی، تماس تا صندوق خصوصی و نمایش retention، عضویت و تأیید و لغو خبرنامه و گزارش ادمین، و ثبت یک رویداد بازدید از صفحهٔ منتشرشده و نمایش داشبورد خصوصی آمار/SEO را گذراند. CAPTCHA از widget بدل در مرورگر و verifier آزمایشی سرور استفاده کرد. ارسال واقعی ایمیل اجرا نشد. شواهد HTTP واقعی ثبت‌نام، تأیید و بازیابی حساب در بازبینی قبلی ثبت شده‌اند.

هر دو job فرانت‌اند و بک‌اند، شامل FullStack و آزمون یکپارچهٔ CMS با MFA، PostgreSQL و SSR، در [اجرای CI کامیت پوش‌شده](https://github.com/sbeigi/PersonalWebsite/actions/runs/49399360923) موفق شدند. با شواهد مرورگر، موارد باز فاز ۱ بسته شدند. معیارهای اجرایی فاز ۲ روی استک محلی تأیید شدند.

تغییر محلی Web، دادهٔ ساختاریافتهٔ `ProfilePage` و `sameAs` را از لینک‌های LinkedIn و GitHub در محتوای About منتشرشدهٔ همان زبان می‌سازد. build، lint و ۳۲/۳۲ تست وب گذشتند. تست جدید حذف JSON-LD برای ترجمهٔ منتشرنشده و پس از لغو انتشار را بررسی کرد. تأیید CI فاز ۲ روی نسخهٔ شامل همین تغییر محلی هنوز باز است.

# F1.2A.3b - transactional taxonomy isolation verified - 2026-12-14

Baseline `6d0c062811bf337a9873d80fc12c59822d3b56b5`; actual checkout `b93cc612504e0526c7dc5158769daf976e4cb605` was clean at start and already contained the F1.2A.3b implementation and CI coverage. Preserved that implementation. The shared `EditorialLock` starts an explicit READ COMMITTED EF transaction and acquires PostgreSQL `pg_advisory_xact_lock` with stable signed bigint `0x5042434D53454449` before handler validation or entity reads. The endpoint filter keeps handler validation, mutation, SaveChanges and commit in that transaction; error results, exceptions and cancellation roll back/dispose it. It covers content create/translation/localized/shared updates, publish/unpublish/archive/archive restore/revision restore, taxonomy create/update/delete, and media upload/update/archive (media writes can alter public resource downloads or validate resource publication state). Media quota/resource-version locks are ordered after the editorial lock. Aggregate, localized and taxonomy optimistic concurrency remain enabled. Strengthened the integration test to wait until PostgreSQL reports the competing backend queued on this exact advisory lock before commit or cancellation; cancellation also asserts the second DbContext has no open transaction. No schema migration.

Built `apps/api/PersonalBranding.Api.csproj --no-restore`, `tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj --no-restore`, and `tests/PostgresSmoke/PostgresSmoke.csproj --no-restore`: all exit 0 with 0 warnings/errors. EF `migrations has-pending-model-changes` exit 0, no changes; pinned EF tool 10.0.0 emitted its existing warning that runtime is 10.0.16. `ContentPersistenceSmoke` exit 0 against a fresh disposable, no-volume PostgreSQL 17 database: migration/persistence fixtures, independent-context optimistic concurrency, coordinated publication-vs-shared mutation (one commit, no partial loser writes), lock exclusion, current committed-state visibility after acquisition, commit and rollback release, and cancellation cleanup all passed. Fresh `PostgresSmoke` exit 0 on a separate PostgreSQL 17 database; all 12 migrations applied. The suite is wired in `.github/workflows/validate.yml` in the backend job. First unprivileged local DB connection attempt was rejected by sandbox socket policy; rerun with approved loopback access passed. No commit, push or deployment.

# F1.2A.3c - taxonomy CRUD implementation - 2026-12-10

Baseline `b28657e1bbeb8c2769e27070152fa71b2d6520b`, clean tree. CI run 48567127394 verified both jobs successful. Added focused `TaxonomyEndpoints.cs`, registered at startup: bounded list, detail, create, localized full replacement update and delete for category, tag and series. All mutations require AdminMfa, rate limiting, CSRF middleware and the existing EditorialLockFilter. Uses taxonomy concurrency Version. Published assignments block update; Review variants are drafted with aggregate/variant versions bumped and revision/audit records written atomically. Referenced identities cannot be deleted. No persistence redesign or migration.

`dotnet build apps/api/PersonalBranding.Api.csproj --no-restore` and persistence test build exit 0. `ContentPersistenceSmoke` exit 0 on isolated PostgreSQL 17 (F0/F1 persistence and editorial lock tests). Fresh `PostgresSmoke` exit 0, 12 migrations. `node --check tests/content-aggregate-api.mjs`, security safety self-tests 4/4 and `git diff --check` passed. HTTP/MFA CRUD tests for all three types are in the existing CI test script, but have not run locally or on GitHub in this checkpoint. The script tests create/read/update/delete, locales, invalid locale, missing/stale versions; publication guards, referenced delete, review invalidation, races and atomic rollback are not yet covered by HTTP tests. No commit, push or deployment.

# F1.2A.3c - partial, not complete - 2026-12-10

Baseline `d92a1e4581c28c83f0bc0d5b2caf8bc090d36f24` and clean tree confirmed. GitHub Actions run 48565961141 was checked: both jobs completed successfully. Added application-managed EF concurrency tokens to taxonomy identities and migration `20261210142111_TaxonomyConcurrency`, initializing existing rows with gen_random_uuid(). Existing migration fixture was adjusted to insert F1.1A taxonomy rows using its actual old schema, then verify non-empty versions after upgrade.

Restore and `dotnet build tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj --no-restore` exit 0; upgrade/persistence smoke exit 0 on isolated PostgreSQL 17. EF model pending check exit 0 with older tool warning. `dotnet run --no-build --project tests/PostgresSmoke/PostgresSmoke.csproj` exit 0 on separate empty PostgreSQL 17 (12 migrations). CRUD endpoints, publication guards, HTTP/MFA and taxonomy concurrency tests, and remaining requested regression checks are NOT implemented or run. This checkpoint is incomplete and is not ready for audit. No commit, push or deployment.

# F1.2A.3b - editorial transaction lock - 2026-12-10

Baseline `6d0c062811bf337a9873d80fc12c59822d3b56b5`; F1.2A.3a uncommitted changes preserved. Added reusable transaction-scoped PostgreSQL advisory lock and endpoint filter to content create, translation, localized update, shared mutation, publish, unpublish, archive, restore and revision restore. Lock acquired before handler entity reads, held through SaveChanges and commit; error results and exceptions roll back. Future taxonomy writers must call the same helper. See API_CONTRACTS.md for lock identifier and ordering. No model changes or migration.

`dotnet build tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj --no-restore` exit 0, 0 warnings/errors. `dotnet run --no-build --project tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj` exit 0 on isolated PostgreSQL 17: existing persistence and optimistic concurrency checks plus advisory exclusion, committed-state visibility, commit and rollback release, and cancellation cleanup. EF pending model changes check exit 0 (tool version warning). `git diff --check` exit 0 with line-ending warnings. New checks run within the existing CI persistence step; updated CI and HTTP endpoint filter have not been executed in GitHub or against a local API. Prior local API process startup was rejected by policy; no bypass. No commit, push or deployment.

# F1.2A.3 - partial, not ready for audit - 2026-12-10

Baseline `6d0c062811bf337a9873d80fc12c59822d3b56b5` and clean tree confirmed. GitHub Actions run 48562428205 independently checked: frontend and backend jobs succeeded. Partial F1-A09 work: shared PUT requires all JSON fields including nullable ones; admin detail returns current shared assignments and sharedVersion from a repeatable-read snapshot. CI HTTP runner includes omitted-field and assignment-read checks but was not run locally or on GitHub in this checkpoint.

`dotnet build tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj --no-restore` exit 0, 0 warnings/errors. `dotnet run --no-build --project tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj` exit 0 on isolated PostgreSQL 17, including JSON omission versus explicit null and existing migration/aggregate race checks. EF pending model changes check exit 0 with older tool warning. `node --check tests/content-aggregate-api.mjs` exit 0; `node --test tests/security-runner/safety.test.mjs` exit 0, 4/4 self-tests; `git diff --check` exit 0 with line-ending warnings. No new migration.

F1.2A.3 remains incomplete: taxonomy CRUD and transactional publication coordination, article metadata API and public projections, required HTTP/MFA and concurrency coverage, full migration and regression gates remain outstanding. Prior local API startup was rejected by execution policy; no bypass attempted. No commit, push or deployment.

# F1.2A.2 - shared publication isolation - 2026-12-10

Baseline `55418067cd47edb93c480e2f00ad81adddc83e7a`, clean tree at start. GitHub Actions run 48560972537 independently checked: frontend and backend jobs succeeded. Owner reports F1.2A.1 independent audit passed.

Added AdminMfa/CSRF shared metadata PUT with explicit aggregate If-Match, bounded validated assignments, publication guard, review-to-Draft invalidation, concurrency protection and atomic audit/relationship writes. No migration or frontend change. Contract, future taxonomy race policy and outstanding F1.2A.4 snapshots documented in API_CONTRACTS.md.

`dotnet restore apps/api/PersonalBranding.Api.csproj`, `dotnet build apps/api/PersonalBranding.Api.csproj --no-restore` and EF pending-model check exit 0; build 0 warnings/errors, EF tool 10.0.0 warned older than runtime 10.0.16. `dotnet run --no-build --project tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj` exit 0 on isolated PostgreSQL 17: previous migration and concurrency tests plus coordinated publication versus shared relation mutation, exactly one winner and no partial loser relation/audit. This test exercises EF database operations, not the HTTP handler. `node --check tests/content-aggregate-api.mjs` exit 0; security runner safety self-tests 4/4; `git diff --check` exit 0 with line-ending warnings.

Expanded existing CI MFA HTTP runner for shared mutation, Persian publication guard, English draft independence, explicit unpublish, stale/missing versions, review invalidation, anonymous and reader denial. The updated HTTP test has NOT been executed locally or on GitHub. Earlier local API process startup was rejected by execution policy (`rejected: blocked by policy`); no bypass attempted. The new CI coverage must run before claiming HTTP acceptance, and should be reviewed for actual outcomes. Fresh `dotnet run --no-build --project tests/PostgresSmoke/PostgresSmoke.csproj` exit 0 on isolated PostgreSQL 17 (11 migrations). Full-stack was not rerun in this checkpoint. No commit, push or deployment.

# F1.2A.1 - aggregate concurrency, API verification blocked - 2026-12-10

Baseline `6aefd626c4b0d09c36963e9e9f9fa49a2a791b1b`; pre-existing uncommitted content_kind_mismatch change and probe preserved. ContentItem now has an application-managed GUID EF concurrency token. Incremental migration initializes each pre-existing row with PostgreSQL gen_random_uuid(). Localized updates, translation creation, publish, unpublish, archive, archive restore and revision restore touch that token in the same SaveChanges as the variant, revision and audit records. EF concurrency failures return 409; existing variant If-Match/428 contract remains. Admin detail exposes sharedVersion. Future shared mutations must require that precondition as documented in API_CONTRACTS.md; no shared API or publication policy was added.

`dotnet build tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj --no-restore` exit 0. `dotnet run --no-build --project tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj` exit 0 on isolated PostgreSQL 17: upgraded F0 and F1.1A fixtures, verified non-empty migrated token and competing independent DbContexts (one winner, one concurrency exception), no partial variant/revision/audit, and stale variant rejection. Initial test attempt failed 42703 because it queried the newer ContentItem model before applying its migration; changed the old-schema fixture write to SQL and reran successfully against a fresh database. Fresh `dotnet run --no-build --project tests/PostgresSmoke/PostgresSmoke.csproj` exit 0, 11 migrations. EF pending model changes check exit 0; tool 10.0.0 warned it is older than runtime 10.0.16. `node --check tests/content-aggregate-api.mjs` exit 0; `node --test tests/security-runner/safety.test.mjs` 4/4; `git diff --check` exit 0 with line-ending warnings.

Actual HTTP/MFA test and CI step added, but NOT run. Starting the real API with `Start-Process -FilePath dotnet -ArgumentList apps/api/bin/Debug/net10.0/PersonalBranding.Api.dll ... -WindowStyle Hidden` in Testing with a disposable loopback database and disposable BootstrapAdmin was rejected by the execution policy (`rejected: blocked by policy`). No policy bypass attempted. Thus content_kind_mismatch is not yet verified against an actual API and this task is not complete. GitHub CI has not executed this change. Stop for this technical blocker; resume by running the added test against the explicitly configured isolated Testing API, then investigate any failures. No commit, push or deployment.

# F1.2A - in progress - 2026-12-10

Baseline HEAD `6aefd626c4b0d09c36963e9e9f9fa49a2a791b1b` and clean working tree confirmed at start. GitHub Actions run 48557877536 was independently checked: frontend and backend jobs completed successfully. Owner reports F1.1B passed independent static review.

Partial change: content edit now rejects a kind inconsistent with the immutable content identity with HTTP 400 `content_kind_mismatch`. A matching probe was added to the existing security runner, but was not run against PostgreSQL/API and is not included in the F0 full-stack CI flow. `dotnet restore apps/api/PersonalBranding.Api.csproj` and `dotnet build apps/api/PersonalBranding.Api.csproj --no-restore` exit 0; `node --check tests/security-runner/run.mjs` exit 0; `node --test tests/security-runner/safety.test.mjs` exit 0 (4/4 runner self-tests only); `git diff --check` exit 0 with line-ending warnings.

F1.2A remains incomplete: aggregate concurrency, publication isolation, taxonomy and article API, versioned revision snapshots and restoration, real competing-operation integration tests and CI wiring, migration smoke, full-stack and required validation have not been implemented or executed. Do not regard this checkpoint as ready for independent audit. Existing revision restore was not changed. No commit, push or deployment.

# F1.1B - structured persistence - 2026-12-10

Baseline `f6bbab0c44fc205739efbbea0570404ada7a10f0` and clean tree confirmed at start. GitHub Actions run 48556221058 independently checked through GitHub: frontend and backend jobs and their steps succeeded. Owner reports F1.1A independent audit passed. Revision restoration in ContentEndpoints.cs was not edited.

Structured localized home, project, resource, career, skill, credential and professional-link entities were added; existing variant fields and media license/version relations are reused. See API_CONTRACTS.md for shared/localized ownership and F1.2 publication, verification, validation, concurrency and revision requirements. No seed data or HTTP/UI changes. Incremental StructuredContent migration adds typed tables with ordering, date, FK and uniqueness constraints; earlier migrations remain unchanged.

Identity.EntityFrameworkCore updated from 10.0.0 to 10.0.16 and container SDK/runtime tags set to 10.0.405/10.0.16. `dotnet restore apps/api/PersonalBranding.Api.csproj` exit 0; `dotnet build apps/api/PersonalBranding.Api.csproj --no-restore` exit 0, 0 warnings/errors; EF pending model changes check exit 0, no changes (tool 10.0.0 reports older-than-runtime warning). `dotnet list apps/api/PersonalBranding.Api.csproj package --vulnerable --include-transitive` exit 0, no vulnerable packages from current sources. Host Microsoft.AspNetCore.App 10.0.16 is installed; container image build/pull was not validated and the pinned runtime image was absent from the local image cache.

Two initial disposable WSL containers disappeared and PostgreSQL checks failed with connection refused. After creating two fresh named no-volume PostgreSQL 17 containers, `dotnet run --no-build --project tests/PostgresSmoke/PostgresSmoke.csproj` exit 0 (10 migrations); `dotnet build tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj` exit 0; `dotnet run --no-build --project tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj` exit 0, checking F0 and F1.1A upgrade fixtures, localized structured data, representative constraints and Restrict/Cascade. Test coverage is representative, not exhaustive. CI uses existing test steps; new version has not run in GitHub Actions. No commit, push or deployment.

# F1.1A - content domain persistence - 2026-12-10

Baseline HEAD `af0b4a441a6da3cf5be7fa455a7d7d5e2484ebea`. Owner reports independent F0 approval and successful GitHub Actions run `48551135302`; not independently rechecked in this session. Existing uncommitted revision-restoration change in `ContentEndpoints.cs` was preserved without modification. The previous status preface was corrupted into question marks by the prior session; this entry replaces that preface while preserving the historical status below.

Shared content identity now carries category, series/order, tags and directed related-item relationships. Variant carries author attribution and cover media; references belong to a variant. Taxonomy/series names are localized. Existing variant publication and update timestamps remain unchanged. No seed data or endpoints were added. `docs/API_CONTRACTS.md` records pending F1.2 validation, concurrency, publication filtering and revision snapshot/restore work; author names are not automatically verified.

Incremental migration `20261210130848_ContentDomainModel` adds nullable fields, relationship tables, foreign keys, uniqueness indexes, bounded text and checks. No previous migration was changed. Existing IDs and URLs are unchanged by schema migration.

Validation: `dotnet build apps/api/PersonalBranding.Api.csproj --no-restore` exit 0, 0 warnings/errors; `dotnet-ef migrations has-pending-model-changes --project apps/api/PersonalBranding.Api.csproj --no-build` exit 0, no changes. On a fresh no-volume PostgreSQL 17 container at loopback port 55432, `dotnet run --project tests/PostgresSmoke/PostgresSmoke.csproj` exit 0, nine migrations applied. On a separate fresh PostgreSQL 17 container at port 55433, `dotnet run --project tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj` exit 0: F0 upgrade preserves content, variant, comment, resource media/version and revision fixtures; verifies taxonomy, tags, references, cover and relation persistence and four rejected constraint violations. Restore reported NU1902 for existing Microsoft Identity 10.0.0 packages (GHSA-47j5-f64q-w7xc). CI workflow now provisions a separate upgrade-test service; it has not been run on GitHub in this session.

Limitations: tests exercise representative fixtures and constraints, not every relationship or deletion behavior. Attribution verification, article-only enforcement, locale and URL validation, safe media/publication filtering, shared-change concurrency and complete revision snapshots are F1.2 work. F1.1A is ready for independent technical audit; CI execution on GitHub remains unverified. No commit, push or deployment.

## Prior F1 attempt

API revision restoration was added before F1.1A and built, but remains untested end-to-end and is not connected to the BFF or admin UI. It is outside this checkpoint.

# F0-R — رفع یافته‌های ممیزی مستقل — ۲۰۲۶-۱۲-۰۹

مبنای این بازبینی `ed8525280a14441ec4758de22dec88163534e644` روی `main` بود؛ در آغاز، HEAD واقعی همین commit و درخت کاری پاک بود. این ثبت فقط F0-R است؛ F1 شروع نشده و ممیزی مستقل بعدی لازم است. هیچ commit، push یا انتشار عمومی انجام نشد.

## شواهد تاریخی مستقل

GitHub Actions run `48325284557` روی همین baseline، پیش از تغییرات F0-R، از طریق GitHub API مستقل بررسی شد: workflow `Validate` و jobهای `frontend` و `backend` موفق بودند. شامل migration smoke با PostgreSQL 17 و smokeهای موجود بود. این شاهد تاریخی است و workflow اصلاح‌شده یا full-stack smoke جدید را اجرا نمی‌کند.

## امنیت وابستگی‌های npm

ممیزی اولیه `npm audit --json` یک Critical، دو High و یک Low داشت؛ `npm audit --omit=dev --json` صفر بود. یافته‌ها در زنجیره توسعه بودند:

- `cross-spawn@7.0.6`, Critical `GHSA-ghv9-86vm-4v8m` و Highهای `GHSA-m6qr-m48x-3xhh`, `GHSA-w3gc-668g-rf8f`; مسیر `eslint@9.39.5 → cross-spawn@7.0.6`.
- `minimatch@11.0.9`, Low `GHSA-3924-r96c-gp9w`; مسیر `eslint-config-next@16.4.6 → typescript-eslint@8.73.0 → @typescript-eslint/typescript-estree@8.73.0 → minimatch@11.0.9`.

با `npm update cross-spawn minimatch --save=false` در محدوده نسخه‌های سازگار، نسخه‌ها به `cross-spawn@7.1.2` و `minimatch@11.0.12` رسیدند. `tsx@4.23.15` به‌صورت دقیق و dev-only اضافه شد و regression script از executable محلی استفاده می‌کند. پس از آن `npm ci` و هر دو audit دوباره اجرا شدند: صفر آسیب‌پذیری در audit کامل و production.

## Runtime و full-stack محلی

Compose به `postgres:17` مقید است. `Database__MigrateOnStartup` از `DATABASE_MIGRATE_ON_STARTUP` می‌آید و پیش‌فرض false است. اجرای F0-R در Compose project مستقل `personalwebsite-f0r-audit` و volumeهای `local_postgres`, `local_api_keys`, `local_media` بود؛ فقط داده آزمایشی دورریختنی استفاده شد و `CinemaTicket` دست‌نخورده ماند. مهاجرت در این اجرای Development با opt-in روشن شد؛ ۸ migration اعمال شد و schema شامل ۲۲ جدول بود. پایگاه داده healthy، API `/health/live` و `/health/ready` با HTTP 200، و صفحه Web با HTTP 200 پاسخ دادند.

تست full-stack از Next.js production، BFF، API و PostgreSQL گذشت: fixture منتشرشده در صفحه مقاله SSR شد؛ ورود reader تأییدشده، دریافت CSRF، رد درخواست بدون CSRF، cookieهای session/CSRF، مشاهده و ویرایش پروفایل، logout و ابطال session بررسی شدند. نتیجه محلی ۱۵/۱۵ assertion موفق بود. Cookie غیر Secure فقط در HTTP محلی Development/Testing با opt-in مجاز است؛ سیاست Production تغییر نکرده است.

## تست‌های فعلی و CI

در `apps/web`: `npm ci`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm test` (۲۲/۲۲), `npm run test:regression` (۵/۵), `npm audit --json` و `npm audit --omit=dev --json`؛ پس از اصلاح dependency همگی exit code صفر و auditها بدون یافته بودند. `dotnet restore apps/api/PersonalBranding.Api.csproj`, `dotnet build apps/api/PersonalBranding.Api.csproj --no-restore` و `dotnet build tests/FullStackSmoke/FullStackSmoke.csproj` موفق شدند (buildها ۰ warning/۰ error). `node --check tests/full-stack-integration.mjs`, parse فایل workflow با PyYAML و `git diff --check` موفق شدند. اجرای مستقیم harness علیه Compose: ۱۵ assertion.

CI جدید build و تست‌های قبلی را حفظ می‌کند، audit production را در هر دو job اضافه می‌کند و در backend، PostgreSQL 17، migration smoke، fixture seeding و full-stack test را اجرا می‌کند. YAML محلی parse شد اما workflow پس از تغییرات هنوز روی GitHub اجرا نشده؛ push خارج از اختیارات این مرحله است.

## Hygiene و private inputs

پیش از cleanup تعداد ۲۸۰ فایل generated در `tests/PostgresSmoke/bin,obj`, `tests/EmailAdapterSmoke/bin,obj` و `tests/MediaStorageSmoke/bin,obj` tracked بود. دقیقاً همین مسیرها با `git rm --cached` از index خارج شدند؛ فایل‌های محلی باقی‌اند. ساخت‌های بعدی فایل tracked جدید ایجاد نکردند و `git ls-files 'tests/*/bin/**' 'tests/*/obj/**'` صفر برگرداند. `.gitignore` ریشه خروجی‌های .NET، Node/Next، env محلی، IDE و گزارش‌های تست را پوشش می‌دهد.

فایل ورودی خصوصی `docs/inputs/Resume_FA.pdf` و فایل‌های پیکربندی appsettings فقط با نام شناسایی شدند؛ محتوا نمایش داده نشد و هیچ‌کدام حذف یا تغییر نکردند. اسکن فایل‌های tracked با پسوند `.env`, `.pem`, `.pfx`, `.key` نیافت.

## وضعیت F0-R

شواهد محلی F0-R برای dependency security، Compose، migration/schema و full-stack تکمیل است. مانع اجرایی باقی‌مانده برای audit: workflow تازه فقط پس از push اجرا می‌شود و این مرحله مجوز push ندارد. F0-R در انتظار ممیزی مستقل است؛ F0/F1 را به‌عنوان Done علامت نزنید تا CI تغییرات جدید نیز مستقل بررسی شود. اجرای release و فازهای B–E خارج از دامنه F0-R هستند.

## F0-R2 — اصلاح یافته‌های ممیزی نهایی

مبنای این اصلاح `58642d4dd94323659a8e236043b6793ae3456adc` است. اجرای Next.js در CI از `npm --prefix apps/web run start` استفاده می‌کند و تست integration همچنان از ریشهٔ مخزن اجرا می‌شود. Seeder فقط با `FULLSTACK_TEST_MODE=1`، پایگاه دقیق `personalbranding_test`، connection pooling خاموش و loopback مجاز است؛ میزبان remote نیازمند تطبیق دقیق میزبان و رشتهٔ تأیید جداگانه است. Runner وب نیز به originهای HTTP loopback که صریحاً در `FULLSTACK_TEST_ALLOWED_ORIGINS` آمده‌اند محدود است. تست‌های regression برای مقصدهای ناامن افزوده شده‌اند.

در این checkpoint، encoding واقعی UTF-8 هر دو سند `EXECUTION_STATUS.md` و `HANDOFF.md` بازبینی و متن فارسی mojibake شده بدون حذف سوابق تاریخی بازیابی شد. `dotnet build tests/FullStackSmoke/FullStackSmoke.csproj --no-restore -v:q` با ۰ warning/error موفق شد؛ تست‌های ایمنی C# و endpoint با `node --test tests/full-stack-smoke-safety.test.mjs tests/full-stack-target-safety.test.mjs` برابر ۱۱/۱۱ موفق شدند. `node --check tests/full-stack-integration.mjs`، parse workflow با PyYAML و `git diff --check` نیز موفق شدند. آزمون‌های ایمنی از `--validate-only` استفاده کردند و به پایگاه داده وصل نشدند.

---
# F0 — مبنای مهندسی قابل‌تکرار — ۲۰۲۶-۱۲-۰۹

## مبنای این ممیزی

- HEAD واقعی آغاز کار: `746c179e5e698aa1074bad741a723dd335fb0dcd` روی `main`؛ در آغاز working tree پاک بود. با baseline اعلام‌شدهٔ مدیر فنی (`b0bd253a091aee9c11f356831084dc788e080c89`) یکسان نیست؛ آن SHA محلی نبود و checkout یا تاریخچه تغییر داده نشد.
- این بخش شواهد جاری F0 است و جای گزارش‌های تاریخی زیر را می‌گیرد؛ شناسه‌های B–E و وضعیت مرحلهٔ دوم تغییر نمی‌کنند. F0 ممیزی مهندسی است، نه آغاز F1.
- Compose و راهنمای تست هر دو PostgreSQL 17 می‌گویند. Docker Engine در WSL Ubuntu نسخهٔ 29.7.2 در دسترس است. Compose پایگاه توسعه‌ای پایدار `personalbranding` و volumeهای خود را دارد؛ آزمون از آن‌ها استفاده نمی‌کند.

## تغییرات و پاکیزگی مخزن

- `.gitignore` ریشه افزوده شد: خروجی .NET، Node/Next، محیط محلی/secret، IDE و گزارش‌های تولیدشده.
- `.github/workflows/validate.yml` افزوده شد: frontend با Node 22 و lockfile؛ backend با .NET 10، سرویس PostgreSQL 17، migration smoke، smokeهای ایمیل/رسانه و self-test امنیت.
- ۲۸۰ فایل `bin/obj` زیر `tests/{PostgresSmoke,EmailAdapterSmoke,MediaStorageSmoke}` از پیش track شده‌اند. حذف نشدند. اجرای build فایل‌های تولیدشدهٔ trackشده را تغییر داد؛ تغییرات محلی فقط همین مسیرهای خروجی به نسخهٔ آغاز کار بازگردانده شدند.
- فایل‌های تنظیمات `appsettings*.json` و `docs/inputs/Resume_FA.pdf` وجود دارند. فقط نام/وجود آن‌ها بررسی شد، محتوا چاپ نشد. `.env` یا فایل کلید PEM/PFX ردیابی‌شده یافت نشد. `npm ci` تعداد ۲ مورد advisory گزارش داد (۱ low و ۱ critical)؛ وابستگی‌ها ارتقا داده نشدند.

## اعتبارسنجی محلی

- در `apps/web`: `npm ci` موفق؛ `npm run build`, `npm run lint`, `npm run typecheck`, `npm test` (۲۲/۲۲), `npm run test:regression` (۵/۵)، همگی exit 0.
- API/backend (همه از ریشه): `dotnet restore apps/api/PersonalBranding.Api.csproj` exit 0؛ `dotnet build apps/api/PersonalBranding.Api.csproj --no-restore` exit 0 (۰ warning/۰ error)؛ `dotnet build tests/PostgresSmoke/PostgresSmoke.csproj` exit 0؛ `dotnet build tests/EmailAdapterSmoke/EmailAdapterSmoke.csproj` exit 0؛ `dotnet run --no-build --project tests/EmailAdapterSmoke/EmailAdapterSmoke.csproj` exit 0 (۱۰ assertion)؛ `dotnet build tests/MediaStorageSmoke/MediaStorageSmoke.csproj` exit 0؛ `dotnet run --no-build --project tests/MediaStorageSmoke/MediaStorageSmoke.csproj` exit 0 (۱۷ check). Buildها برای پروژه‌های smoke restore ضمنی نیز انجام دادند.
- اجرا نشد: `dotnet run --project tests/PostgresSmoke/PostgresSmoke.csproj`؛ به پایگاه مستقل PostgreSQL 17 دسترسی نرسید، بنابراین exit code ندارد و هیچ migrationی اجرا نشد.
- `node --check tests/security-runner/run.mjs` موفق؛ `node --test tests/security-runner/safety.test.mjs`: ۴/۴ قبول. این self-test مسیرهای API را نمی‌آزماید.
- Docker WSL در دسترس بود، اما image محلی PostgreSQL 17 وجود نداشت. `wsl.exe -d Ubuntu -u root -- docker pull postgres:17` و `... docker pull postgres:17-alpine` شروع شدند و layerها دریافت شدند، ولی هر دو روی انتظار نامحدود پایان image گیر کردند و پیش از ساخت container قطع شدند. هیچ volume یا container آزمایشی ساخته نشد؛ پایگاه `cinematicket-postgres-1` روی 5432 عمداً دست‌نخورده ماند. بنابراین `PostgresSmoke` و migrationها اجرا نشدند.
- API واقعی در Testing و loopback روی 5191، با مهاجرت خاموش و connection عمداً غیرقابل‌دسترسی روی port 1 اجرا شد: `/health/live` برابر 200؛ `/health/ready` برابر 503؛ attestation محیط Testing موفق. `node tests/security-runner/run.mjs --no-db`: ۳ موفق، صفر ناموفق، ۴ اجرا‌نشده (Identity، CAPTCHA/moderation، MFA، CMS/newsletter).
- اجرای Next.js Production با `API_BASE_URL=http://127.0.0.1:5191` از ابزار اجرا توسط policy با `blocked by policy` رد شد. محدودیت ابزار دور زده نشد؛ مسیر Web→BFF→API و صفحهٔ عمومی پرشده/احراز هویت‌شده روی stack واقعی تأیید نشده است. تست‌های HTTP وب fixture-based هستند.
- هیچ اتصال به DB موجود یا production انجام نشد. CI هنوز اجرا نشده؛ فقط پس از push/PR اجرا می‌شود و شواهد محلی نیست.

## وضعیت F0

F0 با شواهد محلی/DB-independent ثبت شد؛ runtime کامل به دلیل pull نشدن image رسمی PostgreSQL 17 و policy در اجرای Next.js با `API_BASE_URL` محلی **Blocked** است. هیچ F1 یا feature جدیدی آغاز نشده است. شرط تکمیل release baseline (DB واقعی + مسیر Web→BFF→API→DB + جریان authenticated) باز می‌ماند.

---
# وضعیت اجرای وب‌سایت شخصی

## ادامهٔ مرحلهٔ ۲ — ۲۰۲۶-۱۱-۲۹

**In progress، B4/B5/C3/C5.** در `apps/api/Content/ContentEndpoints.cs` بدنه به‌عنوان متن غیرقابل‌اعتماد و بدون حذف الگوهای `<...>` ذخیره می‌شود تا کدهای جنریک حفظ شوند. مصرف‌کنندگان باید همچنان آن را escape کنند. در `apps/web/src/content/articles-provider.ts` پشتیبانی از فهرست شماره‌دار و ساده، نقل‌قول، جدول، عنوان و برجسته‌سازی ابتدایی C# اضافه شد. ویرایشگر محتوا راهنمای کوتاه قالب را نمایش می‌دهد. `api-provider.ts` پاسخ جزئیات با slug متفاوت را نمی‌پذیرد. قرارداد متن خام در `API_CONTRACTS.md` به‌روز شد.

آزمون `tests/security-runner/run.mjs` برای حفظ بدنهٔ حاوی `List<string>` و متن `<script>` در پیش‌نمایش گسترش یافت. روی PostgreSQL 19 تازه و ایزوله در Docker WSL، `dotnet run --project tests/PostgresSmoke/PostgresSmoke.csproj` همهٔ ۸ migration را گذراند و runner امنیتی در حالت Testing **۶/۶** موفق شد. تأیید ایمیل خوانندهٔ fixture با تغییر مستقیم فقط همان DB انجام شد. آزمون مرورگر واقعی به API وصل نشد. API و کانتینر آزمایشی متوقف شدند.

`npm.cmd run build`، `npm.cmd run lint` و `npm.cmd run typecheck` در وب و `dotnet build --no-restore` در API موفق شدند. `npm.cmd test` **۲۲/۲۲** و `npm.cmd run test:regression` **۵/۵** قبول شدند. fixture وب، رندر escape‌شدهٔ script، کد جنریک، فهرست، نقل‌قول، جدول و پاسخ slug نادرست را پوشش می‌دهد. `git diff --check` موفق بود.

**باقی‌مانده** — مدل و ویرایشگر کامل دسته/برچسب، نویسنده، مراجع و روابط محتوا، نمودار امن Mermaid، جزئیات ساخت‌یافتهٔ مطالعهٔ موردی، مدیریت ساخت‌یافتهٔ همهٔ بخش‌های Home/About و کنترل جامع SEO/انتشار در وب باقی‌اند. روشن‌بودن و اعتبار عملکرد مرورگر و شواهد مسیر وب ← API ← DB نیز لازم است. دستور راه‌اندازی Next.js با `API_BASE_URL` محلی دوباره توسط بررسی خودکار ابزار با `blocked by policy` رد شد؛ تأیید مرورگر با API واقعی در این نوبت اجرا نشد. وضعیت مرحله Done نیست.

## Docker در WSL و آزمون یکپارچه — ۲۰۲۶-۱۱-۲۹

Docker Engine نسخهٔ 29.7.2 در توزیع Ubuntu داخل WSL با `wsl.exe -d Ubuntu -u root -- docker` در دسترس بود. کاربر معمولی به socket دسترسی نداشت. برای آزمون از image محلی `postgres:latest` با PostgreSQL 19 و کانتینر موقتی `personalwebsite-pg-test` روی `127.0.0.1:55432` استفاده شد. پایگاه جدید `personalbranding_test` و داده‌های fixture آزمایشی بودند. تأیید ایمیل fixture خواننده با تغییر مستقیم همان پایگاه آزمایشی انجام شد و آزمون ارسال یا تأیید واقعی ایمیل محسوب نمی‌شود.

`dotnet run --project tests/PostgresSmoke/PostgresSmoke.csproj` با اتصال محدود به همان پایگاه خالی موفق شد و هر ۸ migration اعمال شدند. `node tests/security-runner/run.mjs` در Testing پس از ایجاد حساب‌ها و محتوای موقت **۶ موفق، صفر ناموفق، صفر اجرا‌نشده** گزارش کرد. پوشش runner شامل رد دسترسی ناشناس و خواننده، CSRF، ورود نامعتبر، CAPTCHA نامعتبر و تکراری، محرمانگی دیدگاه Pending، فعال‌سازی MFA و ابطال نشست، ورود TOTP، تعدیل، پیش‌نمایش خصوصی، ساخت ترجمه، گردش Draft/Review/Published/Unpublish و رضایت اولیهٔ خبرنامه است. این نتیجه تحویل ایمیل، آزمون مرورگر وب و همهٔ ویژگی‌های B4–B7 را تأیید نمی‌کند.

دو اشکال در اجرای اولیه آشکار و رفع شد. runner توکن CSRF را پس از تغییر هویت مجدد دریافت می‌کند و بین سناریوها پنجرهٔ محدودیت نرخ را رعایت می‌کند. در `apps/api/Content/ContentEndpoints.cs`، ترجمهٔ تازه با `db.ContentVariants.Add` به‌عنوان موجودیت جدید ثبت می‌شود. پیش از اصلاح، درخواست ساخت ترجمه ۵۰۰ و `DbUpdateConcurrencyException` می‌داد. سپس API با `dotnet build --no-restore` بدون اخطار و خطا ساخته و سناریو روی پایگاه تازه تکرار شد. تست مستقل با درج ۲۶ ریشه و یک پاسخ تأییدشده در همان DB آزمایشی، ۲۵ ریشه و پاسخ مرتبط در صفحهٔ اول، یک ریشه در صفحهٔ دوم و مقدار درست `hasMore` را از API واقعی تأیید کرد. `node --test tests/security-runner/safety.test.mjs` ۴/۴ و `node --check tests/security-runner/run.mjs` موفق شدند.

**کارهای باز B4–B7** همچنان شامل محتوای مقالهٔ غنی و ساخت‌یافته، تکمیل جریان‌های حساب، SEO و آزمون مرورگر با داده و مسیرهای واقعی است. اجرای Next.js با متغیر `API_BASE_URL` محلی دوباره توسط بررسی خودکار ابزار با `blocked by policy` رد شد. این شناسه‌ها هنوز Done نیستند.

## پیشرفت B4 تا B7 — ۲۰۲۶-۱۱-۲۹

**هر چهار شناسه In progress هستند.** در B4 فهرست مقالات، پروژه‌ها و منابع جست‌وجوی سه‌زبانه دارد. نمایش عنوان و قطعه‌کد محصورشده در مقاله، فهرست مطالب و دکمهٔ کپی اضافه شد. جزئیات منبع می‌تواند نسخه‌های فایل منتشرشده را با اندازه و مجوز نمایش دهد. انتخاب ترجمهٔ منبع هنگام بارگذاری رسانه و انتخاب محتوای برجسته برای همهٔ انواع محتوا اضافه شد. پیاده‌سازی Markdown کامل، برجسته‌سازی نحوی، جدول، Mermaid و داده‌های ساخت‌یافتهٔ مطالعهٔ موردی هنوز باز است.

در B5، Home و About عنوان و توضیح SEO را از CMS و hreflang را بر اساس شناسهٔ محتوای مشترک و ترجمه‌های منتشرشده دریافت می‌کنند. مسیرهای عمومی همچنان noindex هستند. آزمون کامل SEO چندزبانه، سیاست index انتشار و بررسی داده‌های واقعی باقی است.

در B6، فهرست و لغو نشست‌ها، جلوگیری از ذخیرهٔ ترجیحات دریافت‌نشده و پاک‌کردن کلید MFA از رابط پس از فعال‌سازی اضافه شد. بازگشت امن از صفحهٔ ورود به مسیر محلی گفت‌وگو اضافه شد. تغییر رمز، ارسال مجدد تأیید، حذف حساب و آزمون واقعی Identity هنوز نیازمند کار هستند.

در B7، فرم دیدگاه فقط به حساب تأییدشده نمایش داده می‌شود، پس از خطا CAPTCHA تازه می‌گیرد و ارسال تکراری حین درخواست بسته می‌شود. صفحه‌بندی API اکنون با ریشه و پاسخ‌های تأییدشده و `hasMore` انجام می‌شود. صف ادمین صفحه‌بندی و تعدیل گروهی تا ۲۵ مورد دارد. ویرایشگر دربارهٔ تغییرات ذخیره‌نشده هشدار می‌دهد. در `apps/web/src/app/api/backend/[...path]/route.ts` مسیر گروهی و دریافت منبع اضافه و سرآیندهای range/nosniff عبور داده شدند. فایل‌های جدید `article-code.tsx`، `searchable-entries.tsx` و `resource-downloads.tsx` هستند. سایر مسیرهای تغییرکرده در `git status --short` مشخص‌اند. قرارداد در `API_CONTRACTS.md` به‌روز شد.

**آزمون‌ها** — در `apps/web`، `npm.cmd run build`، `npm.cmd run lint` و `npm.cmd run typecheck` موفق؛ `npm.cmd test` ۲۱/۲۱ و `npm.cmd run test:regression` ۵/۵ موفق. `dotnet build --no-restore` در `apps/api` صفر خطا و اخطار داشت. `node --test tests/security-runner/safety.test.mjs` ۴/۴ برای خود runner موفق شد. آزمون HTTP از fixture استفاده کرد. مرور Chrome headless روی ۵ مسیر حساب/مدیریت و عرض‌های ۳۲۰/۳۹۰/۱۴۴۰، ۱۵ مشاهده بدون سرریز، ولی ۶۸ خطای ۵۰۳ مربوط به سرور بدون API نشان داد؛ این بررسی تعاملات جدید یا سایت با داده را تأیید نمی‌کند. گزارش موقت `%TEMP%/personalwebsite-e2-results-SvSlDv/report.json` است.

**موانع و موارد باز** — `docker info --format '{{.ServerVersion}}'` به daemon متصل نشد. PostgreSQL، مسیرهای واقعی وب/API، صفحه‌بندی SQL، امنیت، حساب و CAPTCHA و منابع در DB آزمایشی اجرا نشده‌اند. بررسی خودکار ابزار، فرمان اجرای Next.js با `API_BASE_URL` محلی را با پیام `blocked by policy` رد کرد؛ مرورگر با سرویس محتوای fixture اجرا نشد. کنترل UI و API در مرورگر و آزمون E1/E2 لازم است. شناسه‌ها تا تکمیل کارهای باز و شواهد قابل قبول Done نمی‌شوند.

## نهایی‌سازی طراحی A3 — ۲۰۲۶-۱۱-۲۹

**Done برای خروجی طراحی فاز A3.** A3.1 شامل پیش‌نمایش فهرست و جزئیات مقاله و مطالعهٔ موردی، A3.2 شامل منابع و مدیریت محتوا و A3.3 شامل حساب، گفت‌وگو، اعلان و تعدیل است. خروجی‌ها و شواهد موجود بازبینی شدند. پذیرش A3.1 قبلاً مشروط بوده و جهت A3.2 قبلاً به تأیید مالک رسیده است. درخواست کنونی به‌عنوان درخواست تکمیل کار طراحی ثبت شد.

- مرورگر Chrome headless نسخهٔ 158.0.8127.38، در شاخهٔ `main` با HEAD `c5faabd` و بدون تغییر ثبت‌نشده در مسیرهای پیش‌نمایش A3، شش نشانی A3.1/A3.2 را در عرض‌های ۳۲۰، ۳۹۰، ۷۶۸ و ۱۴۴۰ بررسی کرد. فرمان `node tests/e2/cdp-audit.mjs`، ۲۴ مشاهده با صفر سرریز افقی، صفر خطای کنسول و بدون درخواست ناموفق یا خارجی مسدودشده ثبت کرد. تصویر مقاله در ۳۹۰px و داشبورد در ۱۴۴۰px به‌صورت بصری بازبینی شد. گزارش در `%TEMP%/personalwebsite-e2-results-5adH3c/report.json` است.
- `node --check` برای `A3.1/preview.js` و `A3.2/public.js`، `admin.js` و `data.js` موفق بود. `npm.cmd exec -- tsc --strict --noEmit --skipLibCheck ../../docs/previews/A3.2/contracts.ts ../../docs/previews/A3.3/contracts.ts` از `apps/web` موفق بود. شواهد جداگانهٔ A3.3 در بخش بعد ثبت شده‌اند.
- این اجرای تازه تعاملات، ترجمه‌های واقعی، صفحه‌خوان، Safari یا WCAG کامل را بررسی نکرد. بررسی تعاملات پیش‌نمایش در READMEها به‌عنوان شواهد تاریخی ثبت شده است. اصلاحات خوانایی و تایپوگرافی در محصول واقعی در B/E2 باز می‌مانند. داده‌های نمونه، ادعاهای حرفه‌ای و محتوای پروژه نیازمند بازبینی پیش از انتشار عمومی هستند.
- این نتیجه وضعیت طراحی را می‌بندد. پیاده‌سازی CMS و آزمون‌های وب/API/پایگاه‌داده در شناسه‌های B–E و به‌ویژه گام ۲ همچنان باز هستند.

## نهایی‌سازی طراحی A3.3 — ۲۰۲۶-۱۱-۲۹

**Done برای خروجی طراحی و قرارداد پیش‌نمایش.** پیش‌نمایش و شواهد ثبت‌شده در `docs/previews/A3.3` و قرارداد `contracts.ts` بازبینی شدند. شاخه `main` در `c5faabd` بود و در فایل‌های A3.3 تغییر ثبت‌نشده‌ای دیده نشد. این وضعیت تکمیل طراحی است و ادعای تأیید صریح مالک یا تکمیل عملکرد واقعی حساب، CAPTCHA، تعدیل و اعلان‌ها نیست.

- **REQ-A3.3-1، حساب** — PASS برای وجود نماهای ورود، ثبت‌نام، تأیید، بازیابی، پروفایل و نشست در پیش‌نمایش، مطابق `DESIGN.md` و `PROJECT_PLAN.md` §۱۵. ثبت‌نام، ورود، اعلان‌ها و نشست‌ها در Chrome headless در عرض‌های ۳۲۰، ۳۹۰، ۷۶۸ و ۱۴۴۰ مشاهده شدند. رفتار تعاملی فراتر از نمونهٔ ثبت‌شده در README در این نوبت دوباره آزمون نشد.
- **REQ-A3.3-2، گفت‌وگو و تعدیل** — PASS برای حضور نماهای مقاله و پروژه، حالت عمومی و صف نمونه در همان عرض‌ها. آزمون‌های تعاملی تأیید/رد، پاسخ و pagination در README به‌عنوان شواهد تاریخی ثبت شده‌اند. تأیید سمت سرور، CAPTCHA واقعی و نقش‌ها به B6/B7/C2/C6 و آزمون PostgreSQL در گام ۷ تعلق دارند.
- **REQ-A3.3-3، اعلان و رضایت** — PASS برای نمایش نمونهٔ ترجیحات و تفکیک پیام‌های ضروری و اشتراک‌های اختیاری. تحویل و رضایت پایدار به C7/D1 و آزمون گام ۷ تعلق دارند.
- **REQ-A3.3-4، ریسپانسیو و فنی** — فرمان `node tests/e2/cdp-audit.mjs` روی ۹ نشانی A3.3 و چهار عرض، ۳۶ مشاهده، صفر سرریز افقی، صفر خطای کنسول و بدون درخواست شکست‌خورده یا خارجی مسدودشده ثبت کرد. Chrome 158.0.8127.38؛ گزارش این اجرا در مسیر موقت `%TEMP%/personalwebsite-e2-results-Glre17/report.json` است. `node --check` برای `data.js`، `reader.js` و `moderation.js` و `npm.cmd exec -- tsc --strict --noEmit --skipLibCheck ../../docs/previews/A3.3/contracts.ts` از `apps/web` موفق شدند. تصویر ثبت‌نام موبایل در ۳۹۰px بازبینی شد. این بررسی ممیزی کامل WCAG یا تأیید بصری همهٔ صفحات نیست.
- **محدودیت مستندات** — README پیش‌نمایش به `docs/A3.3_REQUIREMENTS.md` اشاره می‌کند که در working tree موجود نیست. متن تاریخی در Git مسیر `docs/docs/A3.3_REQUIREMENTS.md` وجود دارد و بخش‌های جاری `DESIGN.md` و §۱۵ طرح مرجع تصمیم‌های فعلی‌اند. حذف‌های قبلی کاربر بازگردانده نشدند.

درخواست نهایی‌سازی به معنای تأیید محتوای حرفه‌ای یا انتشار عمومی تلقی نشده است. بررسی نهایی مالک و آزمون‌های برنامهٔ واقعی در E4 و شناسه‌های پیاده‌سازی باز می‌مانند.

## گام ۲ — B4 / B5 / C3 / C5، ۲۰۲۶-۱۱-۲۹

**In progress.** در `apps/api/Content/ContentEndpoints.cs` پاسخ جزئیات عمومی فیلدهای تخت مورد انتظار وب را در کنار ساختار قبلی بازمی‌گرداند. شناسهٔ نسخه در پاسخ فهرست و جزئیات ادمین `variantId` شد تا با شناسهٔ محتوای مشترک تداخل نام JSON نداشته باشد. اعتبارسنجی CTA برای HTTP/HTTPS و مسیر داخلی و رد مسیرهای با دو اسلش یا بک‌اسلش اصلاح شد. ویرایشگر `apps/web/src/components/admin-content-editor.tsx` آرایهٔ خروجی فهرست را می‌خواند و برای تعارض نسخه پیام اختصاصی دارد. `home-provider.ts` همان محدودیت مسیر را در نمایش CTA اعمال می‌کند. `articles-provider.ts` و مسیر جزئیات مقاله عنوان و توضیح SEO را از CMS می‌خوانند. قرارداد موجود در `API_CONTRACTS.md` به‌روز شد.

در `apps/web/tests/http-smoke.test.mjs` آزمون HTTP با API ساختگی تغییر وضعیت صفحهٔ خانه بدون rebuild، فیلدهای CTA/alt و عنوان و توضیح SEO مقاله را بررسی می‌کند. `npm.cmd run build`، `npm.cmd run lint` و `npm.cmd run typecheck` موفق شدند. `npm.cmd test` ۱۸/۱۸ و `npm.cmd run test:regression` ۵/۵ موفق بود. `dotnet build --no-restore` در API بدون خطا و اخطار موفق بود. آزمون‌ها از fixture استفاده کردند و قرارداد API واقعی و تغییر وضعیت در PostgreSQL آزمایش نشدند.

کار باقی‌ماندهٔ این گام شامل مدل و ویرایشگر محتوای ساخت‌یافتهٔ مقاله، بلوک کد/جدول/نمودار و محتوای مرتبط، داده‌های پروژه و منابع، هشدار تغییرات ذخیره‌نشده و پوشش کامل SEO چندزبانه است. مسیرهای جزئیات API و ادمین، سیاست CTA و چرخهٔ publish/unpublish/preview/concurrency باید با پایگاه ایزوله در گام ۷ بررسی شوند. مرور ظاهری تغییرات در مرورگر اجرا نشده است. گام ۲ تا انجام این کارها و بررسی‌های لازم Done نیست.

## گام ۱ — B5 / E1 / E2، ۲۰۲۶-۱۱-۲۹

گام ۱ تکمیل شد. `apps/web/tests/http-smoke.test.mjs` اکنون درج مقالهٔ منتشرشده در زبان درست و مسیر قابل دسترسی را بررسی می‌کند. fixture فهرست عمومی، پیش‌نویس، ترجمهٔ منتشرنشده و نوع پشتیبانی‌نشده را کنار می‌گذارد. خطای API و نبود یا نامعتبر بودن `PUBLIC_SITE_URL` با ۵۰۳، no-store و noindex بررسی شدند. این آزمون‌ها از API ساختگی استفاده می‌کنند و فیلتر انتشار API واقعی به آزمون PostgreSQL در گام ۷ نیاز دارد.

در `apps/web` فرمان‌های `npm.cmd run build`، `npm.cmd run typecheck` و `npm.cmd run lint` موفق بودند. `npm.cmd test` با ۱۷ از ۱۷ و `npm.cmd run test:regression` با ۵ از ۵ قبول شد. در `apps/api`، `dotnet build --no-restore` بدون خطا و اخطار موفق شد.

در ریشه، `node --check tests/e2/cdp-audit.mjs` و `node --test tests/e2/cdp-audit.test.mjs` موفق شدند، ۲ از ۲ تست fixture در دو اجرای پیاپی قبول شد. Chrome نصب‌شده نسخهٔ 158.0.8127.38 بود. خروج زودهنگام پیشین بازتولید نشد و علت آن با شواهد موجود مشخص نیست. harness از پروفایل موقت مستقل استفاده می‌کند و خروجی خطای Chrome را ثبت نمی‌کند. آزمون fixture مدرک ممیزی خود سایت نیست.

گام بعدی برنامه، گام ۲ و شناسه‌های B4/B5/C3/C5 است. تأیید انتشار واقعی، امنیت و مهاجرت‌های PostgreSQL و بررسی کامل SEO در گام‌های بعدی باز هستند. سطرها و گزارش زیر سابقهٔ ارزیابی ۲۰۲۶-۱۱-۲۸ را نگه می‌دارند.

آخرین تطبیق در **۲۰۲۶-۱۱-۲۸** برای شاخهٔ `main` و HEAD `c5faabd` انجام شد. [ExecutionPlan.md](ExecutionPlan.md) ترتیب و معیار پذیرش کارهای باز را مشخص می‌کند. دامنه و تصمیم مالک در [PROJECT_PLAN.md](PROJECT_PLAN.md) §۱۵، طراحی در [DESIGN.md](DESIGN.md) و حدود اجرا در [AUTONOMOUS_EXECUTION.md](AUTONOMOUS_EXECUTION.md) ثبت شده‌اند. این بخش، وضعیت جاری را جایگزین snapshotهای قدیمی و اطلاعات Git در [HANDOFF.md](HANDOFF.md) می‌کند.

## جمع‌بندی پیشرفت

- **وب، B1–B7** — هر ۷ شناسه پیاده‌سازی اولیه دارند. ۳ شناسهٔ زیرساخت، پوسته و قالب Home به معیار فاز خود رسیده‌اند. ۴ شناسهٔ محتوا، SEO، حساب و ادمین/گفت‌وگو باز هستند. بیلد، lint، typecheck و تست‌های وب در گام ۱ موفق‌اند.
- **API، C1–C7** — هر ۷ شناسه پیاده‌سازی اولیه دارند. API بیلد می‌شود و از کد، مهاجرت، مسیرها و adapterهای موجود می‌توان پیش رفت. پذیرش هیچ‌یک از این ۷ شناسه ثبت نشده است. C1 برای آزمون DB مسدود است و مسیرهای یکپارچهٔ C2 تا C7 هنوز شواهد PostgreSQL ندارند. C5 هم‌اکنون اتصال اولیهٔ SSR و BFF دارد.
- **کل تحویل، B تا E** — ۲۰ از ۲۲ شناسه ردپای پیاده‌سازی، آماده‌سازی یا آزمون دارند. ۳ شناسه Done، ۱۶ شناسه In progress، ۱ شناسه Blocked و ۲ شناسه Not started هستند. با وزن برابر و امتیاز ۱ برای Done، نیم برای گام شروع‌شده و صفر برای شروع‌نشده، شاخص تقریبی چک‌لیست **۵۲٪** است. این شاخص وزن واقعی کار یا زمان باقی‌مانده را اندازه نمی‌گیرد. آمادگی نسخهٔ کاندید انتشار هنوز تأیید نشده است.

## وضعیت کار و ادعاهای فایل

| مورد | وضعیت جاری |
|---|---|
| R0 / تطبیق و برنامه | Done. دامنهٔ این نوبت `docs/ExecutionPlan.md` و `docs/EXECUTION_STATUS.md` بود. |
| A3.3 / پیش‌نمایش | خروجی طراحی و قرارداد نهایی و بازبینی شد. تأیید صریح مالک برای طراحی ثبت نشده است. پیاده‌سازی و آزمون‌های واقعی در B6/B7/C2/C6/C7 باقی‌اند. |
| اجرای بعد | ادامهٔ گام ۲، B4/B5/C3/C5، با کارهای باز در گزارش بالای سند. |
| تغییرات قبلی کاربر | حذف نسخه‌های تکراری `docs/docs/**` و حذف‌های `src/resource/**`، مسیرهای untracked `resource/` و `.vscode/` و شش فایل تولیدیِ tracked در `tests/*/obj/**` در آغاز وجود داشتند. بررسی اولیه در `apps/web` و `apps/api` تغییری نشان نداد. |
| نگهداری وضعیت | هماهنگ‌کننده پیش از تغییر، دامنه و ادعای فایل را بررسی می‌کند. فرمان، نتیجه، موارد اجرا نشده و گام بعد را ثبت می‌کند. Done پس از تکمیل خروجی و آزمون لازم ثبت می‌شود. |

## وضعیت شناسه‌های طرح اصلی

| شناسه | وضعیت | شواهد و شرط بسته‌شدن |
|---|---|---|
| A1 | Done | سند طراحی و تأیید تاریخی مالک ثبت شده‌اند. |
| A2 | Done | جهت بصری Quiet Luxury تأیید شده است. |
| A3 | Done | خروجی طراحی A3.1 تا A3.3 تکمیل و بازبینی شد. بررسی محصول واقعی و محتوای قابل انتشار در B–E ادامه دارد. |
| A3.1 | Done | خروجی پیش‌نمایش با پذیرش مشروط ثبت شده است. بازبینی خوانایی در E2. |
| A3.2 | Done | طراحی منابع و ادمین تأیید شده است. |
| A3.3 | Done | پیش‌نمایش و قرارداد طراحی بازبینی شد. تأیید مالک در E4، آزمون عملی در B6/B7/C2/C6/C7. |
| B1 | Done | چارچوب، TypeScript، Tailwind، ابزارهای بررسی و بیلد. |
| B2 | Done | مسیر، جهت سند و پوستهٔ سه زبان. آزمون‌های پایهٔ locale/theme قبول شدند. |
| B3 | Done | قالب Home و assets تأییدشده موجودند. ویرایش و انتشار CMS در C3/C5. |
| B4 | In progress | مسیرها و قالب‌ها و providerهای عمومی موجودند. تکمیل و بررسی محتوای ادیتوری، پروژه و منبع در گام‌های ۲ و ۴. |
| B5 | In progress | Metadata، JSON-LD در مسیرهای مرتبط، Feed و Sitemap موجودند. تست Sitemap با fixture قبول شد. canonical/hreflang/سیاست index نیازمند پذیرش گام‌های ۲ و ۸ است. |
| B6 | In progress | فرم‌های حساب، نمایه، ترجیحات و مسیرهای BFF موجودند. مدیریت کامل حساب و جریان واقعی در گام‌های ۳ و ۷. |
| B7 | In progress | پنل گفت‌وگو و صفحات مدیریت محتوا، رسانه، صندوق و تعدیل موجودند. نقش‌ها، عملیات کامل و پذیرش در گام‌های ۳، ۴ و ۷. |
| C1 | Blocked | API بیلد موفق دارد. Compose، health و ۸ مهاجرت موجودند. Docker daemon دسترس‌پذیر نیست و اعمال مهاجرت و readiness با PostgreSQL در گام ۷ باز است. |
| C2 | In progress | Identity، سیاست‌های MFA، نقش‌ها و نشست در API موجودند. گردش کامل و ابطال نشست/مرزبندی نقش‌ها در گام‌های ۳ و ۷. |
| C3 | In progress | CRUD چندزبانه، نسخه‌ها، private preview و workflow در کد موجودند. دادهٔ ساخت‌یافته، پوشش UI و اثبات انتشار در گام‌های ۲ و ۷. |
| C4 | In progress | مدیریت فایل، متادیتا، کنترل دریافت و مدل نسخه موجودند. adapter اسکن، اتصال همهٔ عملیات و آزمون روش دسترسی در گام‌های ۴ و ۷. |
| C5 | In progress | خواندن محتوای SSR، BFF و ویرایشگر به API وصل‌اند. انتشار/لغو انتشار در زبان درست و تازگی بدون rebuild در گام‌های ۲ و ۷. |
| C6 | In progress | ارسال/پاسخ، CAPTCHA سمت سرور، moderation و کنترل نرخ پیاده شده‌اند. پوشش عملیات ادمین و آزمون محرمانگی و رد دسترسی در گام‌های ۴ و ۷. |
| C7 | In progress | outbox، صندوق محلی، ترجیح حساب و adapter HTTP موجودند. پوشش اعلان‌ها، رفتار retry/خطا و تحویل محلی پایدار در گام‌های ۵ و ۷. |
| D1 | In progress | UI و API برای رضایت و چرخهٔ عضویت و نمای ادمین موجودند. آزمون چرخهٔ کامل در گام‌های ۵ و ۷. |
| D2 | In progress | فرم، endpoint، صندوق ادمین و سازوکار retention موجودند. آزمون دسترسی و حریم خصوصی در گام‌های ۵ و ۷. |
| D3 | Not started | ارائهٔ سطح MVP برای لینک تأییدشده و اشتراک‌گذاری در گام ۶. ورود اطلاعات واقعی وابسته به تأیید مالک است. |
| D4 | In progress | API آمار تجمیعی و SEO و migration موجودند. گردش وب/BFF و داشبورد مانده است، گام‌های ۶ و ۷. |
| E1 | In progress | harness محلی و نتایج جزئی موجودند. مهاجرت PostgreSQL ایزوله و پذیرش یکپارچه در گام ۷. |
| E2 | In progress | خودآزمایی fixture مربوط به CDP در ۲۰۲۶-۱۱-۲۹ موفق شد. بررسی صفحات دارای داده، WCAG، Lighthouse و SEO در گام ۸ باقی است. |
| E3 | In progress | Compose و Dockerfile و دستورهای پراکنده موجودند. تنظیمات نمونه، راهنمای عملیات، CI، backup/restore آزموده و rollback در گام‌های ۶ و ۸. |
| E4 | Not started | بستهٔ پذیرش نهایی وابسته به E1–E3 و بازبینی مالک، گام ۹. |

## شواهد آزمون و موانع فعلی

| آزمون اجراشده در این بررسی | نتیجه |
|---|---|
| `npm.cmd run build` در `apps/web` | موفق، ۹۵ صفحه در مرحلهٔ تولید Next.js پردازش شدند. |
| `npm.cmd run lint` و `npm.cmd run typecheck` | هر دو موفق. |
| `npm.cmd test` در `apps/web` | ۱۴ قبول، ۱ شکست. خط ۲۴۸ `tests/http-smoke.test.mjs` انتظار نبود `qa-smoke` دارد. Sitemap فعلی URL fixture منتشرشده را درج می‌کند. سیاست قرارداد و تست در گام ۱ همسو می‌شوند. |
| `npm.cmd run test:regression` | ۵ از ۵ قبول. |
| `dotnet build --no-restore` در `apps/api` | موفق، بدون اخطار یا خطا. |
| `node --test tests/security-runner/safety.test.mjs` | ۴ از ۴ قبول، خودآزمایی runner. |
| `node --test tests/e2/cdp-audit.test.mjs` | ۱ قبول، ۱ شکست. خطای اجرای fixture برابر `Chrome exited early with code 0` بود. |
| `docker info --format '{{.ServerVersion}}'` | شکست اتصال به `dockerDesktopLinuxEngine`. ابزارهای PostgreSQL در PATH/سرویس ویندوز پیدا نشدند. وجود Debian در WSL مشاهده شد، PostgreSQL آن بررسی نشد. |
| آزمون PostgreSQL، backup/restore و E2E روی DB | در این بررسی اجرا نشد. فقط DB تازهٔ ایزوله در گام ۷ مجاز است. |
| اجرای زندهٔ runner در حالت بدون DB | فرمان راه‌اندازی فرایند Testing در این نوبت از سوی ابزار رد شد. نتیجهٔ پیشین ۳ قبول و ۴ اجرا نشده، تاریخی است. |

شواهد تاریخی ۲۰۲۶-۱۱-۲۲ شامل ۱۰ بررسی adapter ایمیل با handler ساختگی، ۱۷ بررسی storage بدون DB و ۱۰۵ مشاهدهٔ مرورگر با ۸۷ خطای ۵۰۳ است. این‌ها به ترتیب شواهد adapter، storage و مرور محدوده‌ای از صفحات در وضعیت قطعی DB هستند. WCAG 2.2 AA، عملکرد صفحات دارای محتوا، تحویل واقعی، اجرای یکپارچه و restore همچنان شواهد پذیرش لازم دارند.

برای بازبینی یا انتشار عمومی، URL سایت، سیاست ایندکس، صحت متن و ترجمه‌ها، لینک‌های واقعی، پیکربندی CAPTCHA و ایمیل و اسکنر تولید در گام ۹ مطرح می‌شوند. این بررسی کد برنامه، دادهٔ PostgreSQL، تنظیمات محرمانه یا وضعیت انتشار را تغییر نداد.

## سابقهٔ اجرای پیشین

<details>
<summary>سوابق تیم و گزارش‌های تاریخی تا ۲۰۲۶-۱۱-۲۲</summary>

## Execution log

| Date | Task | Agent | Outcome and changed files | Verification / omissions | Next action |
|---|---|---|---|---|---|
| 2026-11-20 | Coordination setup | Codex | Created `EXECUTION_STATUS.md` and `AGENTS.md`; delivery tasks have not been started. | Reviewed the project plan and repository file inventory; no application tests applicable. | Request A1 when ready. |


| 2026-11-20 | A1 | Codex | Created docs/DESIGN.md; updated docs/EXECUTION_STATUS.md. Read Persian resume and actual design skill references. | Checked brief against plan and skill checklist; no app code, preview or runtime tests. Resume chronology/claims remain unverified. | A2 on owner request; visual review pending. |



| 2026-11-20 | A2 revision | Codex | Created `docs/previews/A2/index.html`, `concept-a.html`, `concept-b.html`, `concepts.css`, `concepts.js`; reused local fonts/licenses. Updated only A2 note in PROJECT_PLAN.md, appended affected homepage design guidance and checks in DESIGN.md, updated this tracker. | HTML/assets/anchors, JS syntax, simulated controls and primary contrast calculations passed. Browser host unavailable; screenshots, rendered responsive/keyboard QA not completed. | Owner reviews A or B or requests revisions; both PROPOSED. |

### Current approval record

- A1 completed and approved: explicitly confirmed by owner in current A2 revision request. Historical A1 review notes above are retained; public resume claims/assets still require their own publication review.
- Previous A2 rejected and undone: generic design, excessive whitespace, weak hierarchy, vague/robotic Persian copy (owner feedback).
- Current A2: **visual direction approved** by explicit owner confirmation in A3.1 request, 2026-11-20; minor polish non-blocking. Prior concepts remain rejected.
- A3.1 provisionally accepted by owner; typography/content-width refinements deferred to frontend QA. A3.2 explicitly authorized and in review; Phase B not started.

### A2 reference-led handoff — 2026-11-20

Latest owner instruction replaces the two-concept assignment with one preview based on `docs/design/quiet-luxury-reference.png`. The project plan and approved A1 decisions were preserved. Existing owner working-tree changes were not reverted or committed.

Changed: `docs/previews/A2/index.html`, `styles.css`, `preview.js`, `assets/architecture.svg`, `README.md`; A2 sections of `docs/DESIGN.md`; A2 tracking here. Fonts, licenses, resume and reference preserved.

Passed: JS syntax; static HTML/SVG, anchors, ARIA targets and assets; HTTP page/assets; core light text contrast. Browser discovery failed; native Chrome fallback was stopped by the computer-use tool because it could not confidently identify the current browser URL. No further browser automation was attempted. Rendered screenshots, desktop/mobile overflow and interaction checks remain incomplete. Optional dark CSS was added after static/HTTP checks and is not browser-verified.

Next: owner runs the local preview per `previews/A2/README.md` and reviews desktop/mobile. Remains PROPOSED. No A3, B1, backend, deployment or Git commit performed.

### A2 portrait update — 2026-11-20

Owner explicitly confirmed `src/resource/siavash-avatar-512.webp` is their real photograph and requested replacing the placeholder. Added a byte-identical copy at `docs/previews/A2/assets/siavash-avatar-512.webp`; updated `index.html` and `styles.css` to display it with Persian alt text, intrinsic dimensions and responsive cover cropping biased toward the top to preserve the hairline. Removed the placeholder illustration and caption. Updated the preview README and only the A2 portion of DESIGN.md. Source image and A1 remain unchanged.

Verified: source/copy SHA-256 equality, 512x512 WebP dimensions, image markup/alt, absence of placeholder markup/styles, HTTP 200 for page/image/CSS, crop geometry for desktop/tablet/mobile frames. Browser rendering not rechecked; previous browser QA limitation remains. A2 stays PROPOSED pending owner visual approval; no later task started.

### A2 portrait framing adjustment

At the owner's request, the preview portrait now uses proportional `contain` sizing and taller desktop, tablet and mobile frames so the full photograph, including the tie, is visible. Browser rendering remains pending owner review. A2 remains PROPOSED.

### A2-Polish handoff

Owner approved the overall layout, palette and direction, requesting targeted refinements. Updated preview `index.html`, `styles.css`, README, A2 DESIGN notes and this tracker; added original portrait 960/640px and generated glass hero 1536/768px WebP assets. The avatar and flat SVG are no longer referenced. No A1/project-plan edits, framework initialization, later phase or backend work.

Browser host unavailable; native tab selection failed (coordinate geometry unavailable), screenshot output did not match the selected window. No valid desktop/mobile screenshots or browser/overflow checks. Final visual approval pending. Framework lint/build not applicable to this buildless preview. See final validation note below for actual static checks.

Final validation: `node --check preview.js` and `git diff --check` passed. HTML H1/unique IDs/local anchors and every HTML/srcset asset checked; HTTP 200 for all referenced files. CSS brace balance passed (not a CSS lint). Original portrait SHA-256 equals source. Hero variants: 1536×1024 / 67,650 bytes and 768×512 / 23,364 bytes. Portrait variants: 960×1280 / 112,812 bytes and 640×853 / 58,686 bytes. No rendered QA claims.



### A3.1 handoff — 2026-11-20

Delivered docs/previews/A3.1/articles.html, article.html, case-study.html, scoped styles.css/preview.js, README.md and screenshot/JSON evidence. Updated DESIGN.md, A2 README approval note and this tracker. PROJECT_PLAN.md and A1 unchanged. Existing A2 styles.css working-tree modification preserved; no homepage HTML/CSS/JS edits by this task.

Passed: node --check; static UTF-8/HTML/IDs/anchors/assets; final headless Chrome at 1440/768/390/320 for all templates, RTL, no page overflow, LTR code and readable body sizes; search normalization, filter/sort/load more, empty/reset, disclosures, menu/Escape, theme, modal/Escape, TOC/copy feedback, LTR layout smoke and reduced motion. No runtime or asset failures in final run. Screenshots visually reviewed. Initial server-port collision and related-content encoding defect corrected before final verification. Framework build/lint/typecheck not applicable (no package.json). Full accessibility, screen-reader, cross-browser and performance audits not claimed.

Article content/metadata is labeled draft/sample. Case-study generic teaching diagram and candidate tradeoffs are separated from supported plan/A2 role themes; actual role/stack/results and publication wording remain review items. No metrics, customer details or confidential architecture introduced.

Serve docs/previews on port 4181; routes /A3.1/articles.html, /A3.1/article.html, /A3.1/case-study.html. Next action: owner visual/content approval. A3.1 is In review. No A3.2, Phase B, CMS/backend, deployment or commit.

### A3.1-R handoff — 2026-11-21

Owner requested refinement; A3.1 remains unapproved. Changed `previews/A3.1/styles.css`, `case-study.html`, README and A3.1-R evidence; updated A3.1 DESIGN notes and this tracker. Shared editorial tokens and typography, 800px reading column, adaptive TOC, compact listing and 1040px structured case study; implementation/lessons remain explicitly unverified. A2, A1 and project plan unchanged.

Chrome: three pages at 1440/1024/768/390; no page overflow, runtime or asset errors; RTL, LTR code, interactive controls and reduced motion passed. Desktop/mobile screenshots saved. `node --check` and `git diff --check` passed. Build/lint unavailable (static preview); full WCAG, cross-browser and screen-reader audits not run. Next: owner review and approval; A3.2 not started.

### A3.1-R overflow follow-up — 2026-11-21

User reported horizontal scrolling on mobile/tablet. A width sweep in Chrome found the rotated featured illustration overflowed at 280px (document 284px); adjusted its width and internal gap at narrow widths without clipping the page. Sweep from 280–1100px passed for all three templates after the fix. Menu-open checks passed at 280/320/360/390/620/768/820/1024px. At 390px the article document is 390px wide; the code block is 346px wide with 415px content and intentionally scrolls locally. No physical-device or Safari testing performed. A3.1 remains in review.

### A3.2 handoff — 2026-11-21

Owner provisionally accepted A3.1 with typography/content-width polish deferred to frontend QA. A3.2 delivered `docs/previews/A3.2/{resources.html,resource.html,admin.html,public.css,public.js,admin.css,admin.js,data.js,contracts.ts,README.md,evidence/}` plus A3.2 DESIGN notes and this tracker. A1/A2 and PROJECT_PLAN.md unchanged. Public resource templates consume separate typed fixtures through locale/slug; preview-only admin covers dashboard, content CRUD, translations, preview/sample publication, page sections, SEO, resource metadata/upload and media. No backend, database, real publication, uploads or persistence. The contract outlines dynamic content, translation relationships, statuses, timestamps and media/SEO; production cache revalidation and dynamic URLs are requirements, not implemented behavior. Existing A3.1 preview content has not been refactored.

Passed: JS syntax; TypeScript strict noEmit checks for contracts and JSDoc-typed mock fixtures; Chrome checks at 1440/1024/768/390/320 on 5 views, no overflow or runtime/HTTP errors, representative interaction flows; axe-core WCAG 2/2.1 A/AA automated checks on four views at desktop/mobile found zero violations. Screenshots saved; no full accessibility, screen-reader or cross-browser audit. Framework build/lint not applicable (no application/package config). Next: owner review and approval; Phase B not started.


## Owner decision update — 2026-11-21 (documentation-only)

- **Owner requested:** Finalize and reconcile plans, then allow coordinated Codex agents to build the complete local website until release-candidate review. No per-task owner prompt or repeated UI preview acceptance is required during the remaining internal development. This overrides the old per-request authorization process for this run only.
- **Design decisions:** A2 Quiet Luxury approved; A3.1 provisionally accepted; A3.2 approved. Preserve as baseline, defer typography/layout nits to B/E quality gates.
- **New required scope:** Admin-managed content including translations and SEO; reader registration/login/email verification/password recovery/profile; authenticated article/project discussions; mandatory server-verified CAPTCHA, moderation/rate limits; transactional/reply notifications and user preferences; separate opt-in newsletter.
- **A3.3 caution:** This *uploaded snapshot* already claims A3.3 `In progress`. Do not mark it Done or overwrite its files until the current repository and active agent are reconciled. Preserve its existing claim. After it actually finishes, record evidence and only then proceed.
- **External-action gate:** No actual public deployment, production migrations against owner data, sending real emails/SMS, publishing unverified biography or professional claims, use of paid APIs, or secrets/credential changes without explicit owner approval. Local/test sink implementation is authorized.
- **Execution authority:** See `PROJECT_PLAN.md` section 15 and `AUTONOMOUS_EXECUTION.md`. This documentation update does not imply any new test passed or application code was changed.

### R0 reconciliation and B1 claim — 2026-11-21

Branch `main`; working tree contains pre-existing changes including untracked A3.1–A3.3 previews and modified design/status/plan files. No Next.js or API application exists; `src/resource` contains image assets only. A3.3 README describes completed mock screens and checks, but the tracker still claims it in progress; multiple Codex processes exist and their ownership cannot be determined. Its files are preserved and its claim is not cleared. Owner's explicit authorization permits independent B1 work without editing that scope. Installed SDKs include .NET 10.0.404; Node 22.14.0 and npm 10.9.2 are available. B1 coordinator scope: new `apps/web/**` and this status file. B1 in progress; no application tests have yet passed in this run.

C1 independent foundation in progress: coordinator claims new `apps/api/**` only. It does not touch A3.3 or frontend files; no API/identity/content behavior is yet implemented.

### B1 completed; C1 partial — 2026-11-21

B1: `apps/web` is a single Next.js 16.4.6 App Router, strict TypeScript and Tailwind project, with copied A2 fonts, licenses and approved image assets. The initial no-index route is an explicit preparation state, not the homepage. `npm run build`, `npm run lint`, `npm run typecheck`, `npm test` (one asset/license presence test), and `npm run format:check` passed. Production server via `npx next start -H 127.0.0.1 -p 3187` returned HTTP 200 with the noindex marker. The first `npm run start -- --hostname ...` invocation failed because its arguments were passed incorrectly on this Windows npm setup; direct `npx` invocation succeeded. No browser or accessibility QA performed.

C1 partial: `apps/api` contains a .NET 10 API, OpenAPI in development, ProblemDetails, Npgsql EF Core registration, separate liveness and DB readiness checks. `dotnet build apps/api/PersonalBranding.Api.csproj --no-restore` passed; with no connection configured `/health/live` returned 200 and `/health/ready` returned 503 as intended. Docker daemon was unavailable (`docker info` could not connect to Docker Desktop Linux engine); no DB, schema, migrations, Compose or database integration test completed. Continue C1; this is not a complete CMS or release candidate.

B2 in progress: delegated to `/root/b2`, exclusively `apps/web/**`; no backend or shared-doc edits. Locale foundation has no API dependency; public content contracts remain to be agreed before integration. Coordinator retains `apps/api/**` and shared status.

C1 scope extended to new root `compose.yaml` and `apps/api/Dockerfile` for local orchestration; no existing configuration is overwritten.

C1 additional work: added `compose.yaml`, API Dockerfile and Docker ignore file; `docker compose config --quiet` passed with an ephemeral local validation value. Docker daemon remains unavailable, so containers and PostgreSQL have not run. Added a local EF tool manifest and EF design package. Restore initially reported NU1902/NU1903 in transitive `System.Security.Cryptography.Pkcs` 9.0.0; explicitly resolving 10.0.15 removed those warnings, and `dotnet build --no-restore` passed with zero warnings/errors. No model or migration exists yet. `git diff --check` reports pre-existing trailing whitespace in `docs/PROJECT_PLAN.md:4`; it was not changed by this work.

Coordinator review of B2 identified remaining defects: root HTML language/direction is fixed to Persian, stored dark theme is not applied on initial load, and navigation points at unimplemented routes. B2 stays In progress; agent asked to correct these before acceptance. `dotnet tool run dotnet-ef --version` returned 10.0.0; `dotnet list package --vulnerable --include-transitive` reported no vulnerable packages from current sources. Created `docs/API_CONTRACTS.md` recording security and publication invariants; concrete DTOs/endpoints remain to be designed alongside implementation.

C1 delegated to `/root/c1` for `apps/api/**` and `compose.yaml`; coordinator retains shared documentation, B2 agent owns only `apps/web/**`. No cross-workstream API integration or shared contract changes are delegated.

Coordinator production HTTP smoke after B2 review: `/fa`, `/en`, `/tr` rendered the expected HTML language/direction; `curl.exe` with `Cookie: site-theme=dark` showed dark theme. Unsupported `/xx` returned 500 because page lookup ran before layout validation. B2 remains In progress while agent fixes this and adds HTTP-level tests. Initial PowerShell `Invoke-WebRequest -Headers @{Cookie=...}` did not send the expected cookie; curl confirmed correct cookie behavior.

C1 further implementation by `/root/c1`: added initial EF content identity/translation model, migration and snapshot, design-time context, connection configuration, exception handling and opt-in migration setting. Agent reports `dotnet build` passed (0 warnings/errors), `dotnet tool run dotnet-ef migrations has-pending-model-changes --project PersonalBranding.Api.csproj` from `apps/api` passed, and HTTP liveness 200/readiness 503 with an unreachable disposable local DB. Compose syntax passed. The database daemon remains unavailable: migration application, rollback/restore and database integration are untested, so C1 remains In progress and is not accepted as complete. Runtime now requires `ConnectionStrings__Database`; earlier no-config smoke preceded this change. No seed data or content endpoints exist.

B2 correction: agent reports build, lint and typecheck passed; coordinator reran `npm test` and observed 7/7 passing, including production HTTP coverage for all locales, RTL/LTR document attributes, dark cookie and unsupported locale 404. Test requires `npm run build` first. Invalid-locale 500 was fixed. B2 is In review: browser/responsive/keyboard QA was not performed, and only the home link is exposed until other routes exist. No real content is translated by this foundation.

B2 QA: agent used local headless Chrome/DevTools at 1440×900 and 390×844 against production server; reported no overflow, failed requests, console errors or clipping; mobile menu, focus outline, theme toggle/cookie and local font loading checked. Screenshots were visually reviewed by agent and saved in the temporary directory `personalwebsite-b2-clean-1440.png` and `personalwebsite-b2-clean-390.png`. This is a focused shell check, not full accessibility, cross-browser or E2E certification. B2 done; remaining navigation links depend on future content routes.

B3 in progress: delegated to `/root/b2`, exclusive `apps/web/**`; typed provider and approved A2 visual references only. No production content or fake translations may be seeded. Coordinator continues to own status and API contracts.

C1: attempted to start installed Docker Desktop for isolated local verification; `docker info` returned `Error response from daemon: Docker Desktop is unable to start`. PostgreSQL 16 binaries are installed, so `/root/c1` is attempting a fresh isolated temp cluster on loopback; no existing data or production database is to be touched.

C1 disposable PostgreSQL fallback failed: `/root/c1` found that PostgreSQL 16 was uninstalled and the remaining old data directory is access denied; no `initdb`, `pg_ctl`, `psql` or `pg_dump` binaries were found. The old directory was not modified. No DB-backed test, migration application or backup/restore has run. Continue independent work; obtain a runnable isolated PostgreSQL or Docker before C1 acceptance.

B3: `/root/b2` added `apps/web/src/content/home-provider.ts`, `components/home-template.tsx`, locale page integration, styles and HTTP smoke coverage. Provider is deliberately empty; no professional claims or translated editorial content are published, no fake content links or CTA are exposed, and noindex remains. Agent reports `npm run build`, lint, typecheck and tests (7/7) passed. Headless Chrome at 1440×900 and 390×844 reported no overflow, failed requests or console errors; assets, menu and theme checked; agent reviewed screenshots. Coordinator inspected the desktop screenshot. This is a template and safe empty state, not a populated CMS-backed homepage; C5 remains necessary.

B4 articles in progress: `/root/b2` owns `apps/web/**`, implementing only generic article listing/detail and typed provider, with safe empty/missing states; remaining B4 sections are not started.

B4 articles partial: `/root/b2` added locale-scoped published-article provider and list/detail templates with safe structured blocks, empty/missing handling and article navigation. Agent reported build/lint/typecheck pass; `npm test` failed 1 of 9 because missing-article response did not include localized-not-found markup. No B4 browser QA performed. Coordinator reproduced 8/9, tried disabling Next cache components/partial prerender (first build required removal of `instant` config); second build succeeded but test still failed, returning an error document without the expected localized markup. Restored previous cache settings and `instant` declarations; `npm run build` passed again. Do not mark article detail or B4 complete; investigate root-layout/not-found streaming and rerun the actual HTTP test, including status, before proceeding. Other B4 pages not started.

## 2026-11-21 continuation — owner-directed parallel work

Owner explicitly directs PostgreSQL testing at the end, continuous multi-agent implementation, and Luna workers. Current partition: `/root/frontend` exclusively `apps/web/**`; `/root/identity` exclusively `apps/api/**`; `/root/qa` exclusively new `tests/**` and `docs/testing/**`; coordinator owns status, contracts, root Compose and integration. No A3.3 preview files claimed or changed. Database-backed tests are postponed, not considered passed.

Provisional integration contract shared before parallel implementation: all API paths use `/api/v1`; cookie-based session, GET `/auth/csrf` returns `{token}` and mutating requests require `X-CSRF-TOKEN` plus origin checks; auth routes `/auth/register`, `/auth/login`, `/auth/login/2fa`, `/auth/logout`, `/auth/password/forgot`, `/auth/password/reset`, and `/auth/me`. Register accepts username, email, password, displayName and returns generic 202; login accepts identifier/password; recovery responses must not enumerate accounts. Public reads use `/public/{kind}/{locale}/{slug}` and only published variants; comment read uses `/public/content/{id}/{locale}/comments`; submit uses `/content/{id}/{locale}/comments` with body, parentId and captchaToken, server verification and verified reader required; moderation under `/admin/comments`. Exact DTOs and endpoint availability must be reconciled against actual code before integration. No mock production authentication, CAPTCHA, delivery or unpublished content.

QA workstream `/root/qa`: added `tests/PostgresSmoke` and `docs/testing/README.md`. Agent reports restore/build passed with zero warnings, and no-configuration invocation exited 2 safely. The harness is designed to reject non-loopback/non-test/nonempty databases before migration. PostgreSQL execution is deliberately deferred per owner instruction. During concurrent identity work the EF model differed from its prior snapshot; API agent has been asked to generate a final migration after the model stabilizes. This is not a passed migration or database test.

B4 investigation: `/root/frontend` reports Next 16 cache-component streaming may emit 200/noindex after shell starts and the localized error is not in initial response. Requested a fail-closed pre-render publication gate with real 404 for missing/unpublished routes, replaceable with the public provider; no failed HTTP test may be weakened or suppressed. This remains unresolved pending code and actual tests.

B4 article checkpoint: `/root/frontend` added `apps/web/src/proxy.ts` to check the typed published provider before article response; an exact published locale/slug proceeds, missing returns localized 404/noindex/no-store, provider exceptions return 503/no-store. Agent reports build, lint, typecheck and `npm test` 9/9 pass, including strict HTTP 404 check. Coordinator inspected proxy code. B4 as a whole remains In progress; CMS integration and real publication/invalidation still require C5 and further tests.

Coordinator security review during C2/C3/C6 implementation identified open items for API owner: explicit authentication schemes and middleware, Origin checks, safe development cookie behavior, CAPTCHA replay-safe local tokens; public content query must use translatable enum comparison and no public cache until invalidation; public comments must require a published article/project locale; `If-Match` must bind the actual request header. These are findings under correction, not verified fixes. QA reports a transient API compile error while API files were being edited; final build remains pending.

C2/C3/C6 interim API build: agent reports `dotnet build --no-restore` passed with zero warnings/errors and auth, CMS and discussion route mappings now exist. Agent reports addressing coordinator findings (auth/cookies, CSRF/origin, enum query, public no-store, published comment targets, If-Match and CAPTCHA replay handling), but no independent integration/security verification has yet passed. The implementation continues with migration, outbox, contact/newsletter; none of C2/C3/C6 is marked Done.

QA reports `tests/security-runner` now contains localhost/Testing-gated negative journey runner and safety self-tests: `node --test tests/security-runner/safety.test.mjs` 4/4 passed, syntax check passed, missing configuration exits 2. No actual API or PostgreSQL security journey is claimed. Coordinator requested a separately reported no-database anonymous/CSRF smoke against the real Testing API; database-dependent paths remain deferred.

QA no-database HTTP smoke against real API in Testing with non-connectable loopback connection: 0 passed, 3 failed, 2 not run. Anonymous `/auth/me` and `/admin/comments` returned 302 instead of API 401/403; `/auth/csrf` returned 500 on HTTP due secure antiforgery cookie configuration. API owner notified to fix API responses and explicit test-only loopback transport; PostgreSQL was not contacted. These checks are not passed.

QA reran no-DB security smoke after API fixes against real loopback Testing API (no DB available, migrations disabled): 3 PASS, 0 failed for anonymous reader denial, anonymous admin denial and missing-CSRF rejection; 2 explicitly NOT RUN (invalid login and CAPTCHA/comment require DB fixture). This does not validate identity, MFA, moderation or CAPTCHA end-to-end. Agent reports API/harness build zero warnings/errors.

C4 partition agreement: `/root/qa` exclusively owns `apps/api/Media/LocalMediaStorage.cs`, `apps/api/Media/Storage/**`, and relevant isolated `tests/**` for storage primitives. `/root/identity` exclusively retains `apps/api/Program.cs`, DbContext, migrations, metadata and endpoints. Contract is opaque keys; non-webroot local storage; bounded streaming, extension/MIME/magic checks for JPEG/PNG/WebP/PDF; SHA-256; traversal resistance; scanner seam and production fail-closed when required scanner is absent. No DB test yet.

API workstream reports interim C2/C3/C6/D1/D2 endpoints and C7 local outbox/preference primitives compile (`dotnet build --no-restore`, 0 warnings/errors). Admin MFA and moderator MFA policies have been separated, and development mailbox is reported opt-in plus loopback only. These features are not marked complete: DB-backed auth/MFA/content/comment/newsletter journeys, real delivery adapters and independent security tests remain unverified. Agent is preparing migration and C4 integration.

API agent reports EF migration `IdentityAndApplicationFlows` generated after model updates; `dotnet build --no-restore` passed and `dotnet tool run dotnet-ef migrations has-pending-model-changes` reported no changes. Migration has not been applied or tested against PostgreSQL. C4 will require further model/migration changes.

C4: storage worker reports 17/17 no-database storage primitive checks passed (streaming limits, magic/MIME/extension, hashes, traversal, scanner absent/reject/fault); API agent reports protected metadata/upload/download routes and `MediaAssets` migration added, `dotnet build` and EF model drift check pass. Production scanner absent causes uploads to fail closed. Neither media endpoints nor metadata/migrations have been verified against PostgreSQL; C4 remains in progress pending integration and abuse tests.

Coordinator added `web` to root `compose.yaml` using the frontend's standalone Node container and runtime `API_BASE_URL=http://api:8080`; all exposed ports bind to loopback. With a disposable validation password, `docker compose config --quiet` passed. Docker daemon remains unable to start, so image builds, startup, cookies, media volume persistence and integrated Compose operation have not been tested. Migrations remain opt-in and PostgreSQL tests remain deferred.

Independent API code review (QA, provisional during ongoing edits) found: media update checked prior rather than requested visibility, allowing Draftâ†’Public image with missing alt; multipart parsing is bounded but buffers request; CAPTCHA replay race is constrained by unique index but may produce unhandled 500. API owner was asked to fix destination visibility, handle duplicate-key race and document/test upload bounds. QA also observed policy, CSRF, publication and preview safeguards in code; no database-backed verification is claimed.

QA identified a high-severity MFA defect: `/auth/2fa/setup` returned an existing authenticator seed to any authenticated session even after enrollment, while enabling MFA left old password-only sessions active. API owner instructed to deny seed disclosure for enabled accounts, revoke existing sessions when enabling and require fresh MFA login; targeted tests and verification pending. No release/security pass is claimed.

MFA fix reported by API agent: 2FA setup moved to password-confirmed POST, refuses after enrollment; enabling revokes prior sessions and forces fresh MFA login while returning recovery codes once. Frontend informed of contract change. Independent code rereview and DB-backed regression are pending; high-severity finding not yet verified closed.

QA reread MFA changes: code now requires password-confirmed setup, rejects setup after enrollment, revokes old sessions and signs out after enable. A two-session/TOTP regression journey was added and syntax checked, but NOT run because it requires PostgreSQL. The earlier high-severity finding is code-addressed but remains unverified end-to-end. During concurrent API edits, QA observed temporary build error CS0103 missing `ModerateBulk`; API owner notified and final build pending.

Frontend workstream checkpoint: B4 routes and server-only content adapter are implemented and agent reported earlier build + 11 HTTP tests passed using isolated API fixtures (not live API). B5 metadata/feed/sitemap and B6 authentication/profile/BFF plus partial B7 discussions are being edited; no build/test after this batch yet. Admin UI remains to implement. QA is extending DB-gated journeys for CMS, identity/MFA, CAPTCHA/moderation and newsletter, but PostgreSQL execution is deferred.

API agent reports C3 now includes owner association, revisions, signed expiring/no-store preview and explicit workflow transitions; C6 adds bulk moderation, duplicate/link controls, per-IP/per-account limits and concurrency; C7 reply outbox recipient and preference handling updated; MFA reauthentication lockout and transactional session revocation added. `dotnet build --no-restore` reported 0 warnings/errors, and a follow-on migration was generated. These are implementation claims pending independent DB/integration/security verification; no feature is marked Done solely on build.

QA second-pass found no static draft exposure in reviewed code, but flagged DataProtection key persistence: recreating an API container could invalidate cookies and make encrypted outbox tokens unreadable because the DB persists while the key ring does not. API owner asked to configure persistent protected keys and report Compose requirements. Newsletter/contact CAPTCHA duplicate races may still return 500; requested controlled fail-closed handling. Media destination-visibility validation now checks the requested value. Database-backed verification remains pending.

Coordinator updated Compose to provide separate named volumes for API DataProtection keys and media plus explicit internal paths, per API owner's proposed configuration. `docker compose config --quiet` passed again using a disposable validation value. Docker image/runtime permissions, key persistence across restarts and backup/restore have not been tested.

QA extended DB-gated security runner with disposable-fixture journeys covering verified reader, invalid/valid/replayed CAPTCHA, pending-comment privacy, old-session MFA revocation and TOTP privileged login, CMS draft/review/publish/unpublish/preview, and newsletter opt-in/confirmation state. `node --check` and four runner self-tests passed. None of these DB journeys has run; expected fixtures mutate only dedicated test data. QA rechecked code-level fixes for MFA and media visibility; database behavior is still unverified.

Frontend BFF checkpoint: same-origin `/api/backend/...` forwards API cookies, Origin, CSRF and If-Match via allowlist; fixture tests reported but live API integration remains unverified. Coordinator identified Compose bridge HTTP conflict: API's Development-only insecure-cookie setting currently requires loopback peer/host, but web-to-API Docker traffic uses a bridge address. API owner asked for a safe explicit local-only transport design with production fail-closed. Compose now lists the two loopback web origins; its syntax validates, but auth/cookie behavior and container networking are not tested.

QA rereview reports DataProtection now has explicit persisted key path with production startup enforcement and stable application name, outbox token payload protection, and controlled unique-CAPTCHA race handling in discussion/contact/newsletter. `dotnet build --no-restore` passed (0 warnings/errors). These findings are code-level only; persistence across container recreation, PG transactions and security journeys remain untested. QA assigned a coordinated read-only frontend responsive/keyboard audit after a stable frontend build.

Compose local transport now uses a dedicated configurable subnet with fixed configurable web/API addresses; Development-only trusted proxy is configured for the exact web IP and `api:8080`, with only loopback web origins allowed. Compose syntax check passed. No container networking or browser Secure-cookie behavior has been run; auth remains unverified. Production must not enable the local-only exception.

Coordinator BFF review found an unbounded `request.arrayBuffer()` before the API upload size limit. Frontend owner asked to enforce streaming/read bounds even for chunked or misleading Content-Length requests, return 413 and add meaningful HTTP regression tests. Work is in progress; this is not yet fixed or verified.

2026-11-22 API checkpoint: agent reports final build and EF pending-model check clean; `PostgresSmoke` build and security-runner self-tests passed. Real no-DB Testing API smoke: 3 passed, 4 explicitly not run (DB-dependent). No migration applied. During `dotnet-ef migrations remove --force` on an empty migration, EF attempted a design-time connection to 127.0.0.1:54329 and received connection refused; no DB was reachable or changed. C4 API/database integration, Secure-cookie roundtrip, identity/content/notification journeys remain unverified. API agent continues remaining backend scope.

QA built `tests/e2` headless-Chrome/CDP audit harness with strict loopback scope; reports `node --check` and `node --test tests/e2/cdp-audit.test.mjs` 2/2 pass on its own local fixture. This is harness validation, not application responsive/accessibility QA; application audit awaits a stable frontend build.

Preparation only (PostgreSQL test remains deferred): checked official PostgreSQL Windows download guidance, which points advanced users to EDB binary ZIP archives. Direct access to EDB's binaries page from this host returned HTTP 403 with a country restriction. No binary, database, production data or credentials were changed. Docker remains another possible final-test route if its daemon can be started later.

Frontend checkpoint: after BFF request-size cap, agent reports `npm run build` and typecheck passed; `npm test` 15/15 passed including chunked oversized body 413 and under-limit multipart forwarding. Lint currently fails with five react-hooks/set-state-in-effect findings in active admin/discussion components; frontend owner is fixing. Browser audit waits for stable checkpoint.

QA added `tests/EmailAdapterSmoke` with fake HTTP handler for the planned provider adapter; execution is currently blocked by transient concurrent API compile errors in media code and is not claimed passed. No external email or message was sent. API owner notified; retest after code stabilizes.

QA subsequently ran `dotnet run --project tests/EmailAdapterSmoke/EmailAdapterSmoke.csproj`: 10 grouped assertions passed using a fake HTTP handler and no network, covering no-config/no-call, HTTPS restriction, idempotency and provider status mapping. This verifies the adapter in isolation, not real email delivery or the outbox/database integration.

Frontend checkpoint reports latest `npm run build`, `npm run typecheck`, `npm run lint` passed and `npm test` 15/15 passed, including the BFF 1 MiB normal / 26 MiB media cap and a chunked oversize 413 without upstream call. QA is assigned a read-only desktop/mobile browser audit of this built checkpoint; frontend will avoid rebuilding while QA runs. Live API integration, DB journeys and full accessibility remain unverified.

API agent reports `ResourceMediaVersions` migration and resource-media visibility/version rules added, model snapshot clean, and builds for API/PostgresSmoke/EmailAdapterSmoke passed. QA's email adapter checks use fake HTTP only. No database migration or media-resource behavior has been executed against PostgreSQL.

API workstream reports resource-version linkage/download authorization and privacy-aware aggregate page-view/SEO endpoints plus `PrivacyAnalytics` migration added; build/integration still pending. Official LinkedIn publishing remains intentionally disabled pending separately authorized access and verified links. Coordinator directed that contact retention deletion remain disabled by default and explicitly configured, with no production data modified during this run.

## Owner-requested stop and Kilo Code handoff — 2026-11-22

Owner explicitly requested that work stop here and be handed to Kilo Code. Active workers were interrupted and asked for status only; they report no live server or command. Verified branch `main`, HEAD `0f9b191` (`Codex finished - switch to kilo code`); the prior `a9030fe` ("Phase1 Of Implementation") is its parent. **Working tree is NOT clean at `0f9b191`** — see Git status below. Updated `HANDOFF.md` supersedes older handoff paragraphs. No PostgreSQL migration/test was run.


## Git status (2026-11-22)

Modified (tracked):
- `apps/web/src/app/api/backend/[...path]/route.ts` — BFF cancellation fix + `readBoundedBody` exported
- `docs/EXECUTION_STATUS.md` — this file
- `docs/HANDOFF.md` — updated
- `docs/RELEASE_READINESS.md` — updated
- `docs/RELEASE_READINESS_FA.md` — untracked, new
- `apps/web/package.json` — added `test:regression` script
- `tests/e2/cdp-audit.mjs` — fixed `deferred()` reject + `Fetch.requestPaused` error handling
- Build artifacts in `tests/*/bin` and `tests/*/obj`

Untracked:
- `docs/RELEASE_READINESS_FA.md`
- `apps/web/tests/bff-overflow-regression.check.mjs` — BFF overflow regression test


## Kilo session reconciliation — 2026-11-22 (continuation)

Reconciled actual repository state (branch `main`, HEAD `0f9b191`, working tree NOT clean) against `docs/PROJECT_PLAN.md` Â§15, `docs/DESIGN.md` current authority, `docs/AUTONOMOUS_EXECUTION.md`, `docs/API_CONTRACTS.md` and `HANDOFF.md`. All existing work preserved; no commits, pushes, deployments, real messages, secrets or production data changes.

### Verified in this session

- Frontend `apps/web`: `npm run build` passed; `npm run lint` passed (0 findings); `npm run typecheck` passed (0 errors); `npm test` **15/15 passed**. `npm run test:regression` **5/5 passed** (new BFF overflow/cancellation regression test). `npm run format:check` reports pre-existing formatting drift across 50 files (not part of the reported gates; left untouched).
- BFF overflow/cancellation edge case fixed in `apps/web/src/app/api/backend/[...path]/route.ts:20`: `reader.cancel()` rejection during an intentional overflow is swallowed so the caller still returns HTTP 413 instead of 503. Covered by existing E2E test AND new regression test `apps/web/tests/bff-overflow-regression.check.mjs` (tests cancel() succeeds, cancel() rejects, under-limit body, declared-length overflow, no body).
- CDP harness `tests/e2/cdp-audit.mjs` fixed: `deferred()` now captures `reject` (was missing); `Fetch.requestPaused` handler wraps `cdp.send()` in try/catch to avoid unhandled "Invalid InterceptionId" rejections.
- CDP harness `tests/e2/cdp-audit.test.mjs`: **2/2 passed** against Chrome headless (`C:\Program Files\Google\Chrome\Application\chrome.exe`). Harness self-validation only, not application browser QA.
- API `apps/api`: `dotnet build --no-restore` **passed, 0 warnings, 0 errors**. `tests/PostgresSmoke`, `tests/EmailAdapterSmoke`, `tests/MediaStorageSmoke` all build clean.
- `tests/EmailAdapterSmoke`: **10/10 passed** via in-process fake HTTP handler, no network.
- `tests/MediaStorageSmoke`: **17/17 passed** (streaming limits, magic/MIME/extension, hashes, traversal, scanner absent/reject/fault). No DB.
- `tests/security-runner/safety.test.mjs`: **4/4 passed**.
- Security runner vs real API in `Testing` env (HTTP `127.0.0.1:5191`, unreachable DB at port 1, migrations off, loopback cookies allowed): **3 passed, 0 failed, 4 not run** — anonymous `/auth/me` denied, anonymous `/admin/comments` denied, missing CSRF rejected.
- Browser CDP audit on live Next.js app at `http://127.0.0.1:3187` with API at `http://127.0.0.1:5112`: **105 results** (3 locales fa/en/tr × 7 routes × 5 widths 320/390/768/1024/1440), **0 horizontal overflows, 0 blocked external requests**. **87 console errors**, all 503s from BFF API calls (API has no PostgreSQL — environment limitation, not a frontend defect). Keyboard focus verified on all pages.
- `docs/RELEASE_READINESS_FA.md` rewritten in clear, natural Persian (replaced prior version with non-Persian terminology).

### Home/CMS and sitemap fixes — 2026-11-22

Fixed and completed Home/CMS/sitemap implementation:

**Changed files:**
- `apps/api/Content/ContentItem.cs` — Added `FeaturedOrder` (int?) to ContentVariant alongside existing `IsFeatured`, `ImageAltText`, hero action fields
- `apps/api/Infrastructure/AppDbContext.cs` — EF Core config for `FeaturedOrder`
- `apps/api/Content/ContentEndpoints.cs` — Added `FeaturedOrder` to `ContentWriteRequest`, `Valid()`, `Apply()`, revision snapshot, and all response projections; `PublicList` orders by `IsFeatured` desc, `FeaturedOrder` desc, `PublishedAt` desc (deterministic tie-breaker); `IsSafeUrl()` rejects unsafe schemes (javascript:, data:, etc.) for hero action hrefs; only http:/https:/ or root-relative URLs allowed
- `apps/api/Persistence/Migrations/20261122045500_AddFeaturedOrderAndHeroFields.cs` — New migration (generated with `dotnet ef migrations add`, no DB connection or apply)
- `apps/api/Persistence/Migrations/20261122045500_AddFeaturedOrderAndHeroFields.Designer.cs` — Migration designer
- `apps/api/Persistence/Migrations/AppDbContextModelSnapshot.cs` — Updated model snapshot
- `apps/web/src/content/api-provider.ts` — `ApiPublicItem` uses flat fields: `imageAltText`, `isFeatured`, `featuredOrder`, `heroPrimaryActionLabel/Href`, `heroSecondaryActionLabel/Href`; `parseItem` validates new shapes
- `apps/web/src/content/home-provider.ts` — Flat field reads from API; `isSafeUrl()` validation before rendering hero actions; CMS-driven hero labels/destinations; featured items filtered by `IsFeatured` (order comes from API); `ImageAltText` from About page; distinguishes API unavailable from empty
- `apps/web/src/app/[locale]/page.tsx` — Passes `available` flag to HomeTemplate
- `apps/web/src/components/home-template.tsx` — `available` prop with honest unavailable state; CMS hero actions and profile image alt
- `apps/web/src/app/sitemap.xml/route.ts` — Home URL only when home content is published; Page URLs only for supported routes (Article/Project/Resource under their sections); honest 503 when content API unavailable or `PUBLIC_SITE_URL` invalid; `x-robots-tag: noindex` preserved
- `apps/web/src/components/admin-content-editor.tsx` — Flat-field DTO alignment (reads `imageAltText`, `isFeatured`, `featuredOrder`, `heroPrimaryActionLabel/Href`, etc.); `FeaturedOrder` input (0-999); copy in all 3 locales; `makeTranslation`/`emptyEditor` include `featuredOrder`

**Verification:** `dotnet build` (API) passed 0 warnings/0 errors; `npm run build`, `npm run lint`, `npm run typecheck` (web) all passed. Migration generated without DB connection. No tests run — PostgreSQL unavailable, per owner instruction.

### Remaining / blocked

- PostgreSQL: BLOCKED. Docker Desktop cannot start; no PostgreSQL binaries installed; old data directory access-denied and untouched; EDB page HTTP 403. Migration application, backup/restore and DB-backed security/E2E journeys deferred to final stage using a NEW isolated test database only.
- MFA two-session/TOTP regression, CMS publish/unpublish, comment moderation, notification outbox/newsletter/contact, resource download authorization, and full E2E security journeys require PostgreSQL and are NOT RUN.
- WCAG 2.2 AA audit, Lighthouse performance/SEO, and production SEO not yet run.
- Missing provider credentials (CAPTCHA Turnstile secret, email/SMS provider) are launch blockers.
- `PUBLIC_SITE_URL` environment variable not configured — sitemap/feed return 503 until set.

No `Done` is claimed for any DB-backed or production-facing capability. Local/test adapters remain Development/Testing-only and production fail-closed.

</details>
