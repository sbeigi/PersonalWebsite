# گزارش پذیرش F1 — هستهٔ پویای CMS

مبنای اجرا `b93cc612504e0526c7dc5158769daf976e4cb605` روی شاخهٔ `main` با درخت کاری اولیهٔ پاک بود. دامنهٔ این گزارش F1 است. ۱۲ migration موجود حفظ شد.

## اجرای هماهنگ‌شده — ۱۴ دسامبر ۲۰۲۶

**وضعیت: باز.** مبنای سه checkout نقش‌ها و `origin/main` برابر `6b3aca1c7c6197a37d1bae8e569c481a3eb8f7f6` بود. نتیجهٔ Validate #49365319703 برای همان SHA در GitHub موفق است (هر دو job، frontend و backend؛ ۱۲ دقیقه و ۲ ثانیه). این CI پیش از اصلاح‌های محلی است و نتیجه‌اش به درخت کاری فعلی نسبت داده نمی‌شود.

در بازبینی وب، دو نقص محدود پیدا و اصلاح شد: Sitemap مسیر `/about` را برای locale منتشرشده درج نمی‌کرد؛ RSS schemeهای غیر HTTP(S) در `PUBLIC_SITE_URL` را معتبر می‌پذیرفت. سه فایل وب تغییر کردند: `apps/web/src/app/sitemap.xml/route.ts`، `apps/web/src/app/feed.xml/route.ts` و `apps/web/tests/http-smoke.test.mjs`. `git apply --check` و `git diff --check` موفق شدند.

روی checkout یکپارچهٔ فعلی، شامل تغییرهای F1 و F2، `npm ci`, build، lint، typecheck، تست وب (۳۱/۳۱) و regression (۵/۵) موفق شدند؛ audit وابستگی‌های production نیز ۰ آسیب‌پذیری گزارش کرد. build API بدون هشدار/خطا، build و اجرای EmailAdapterSmoke با ۱۰ assertion و MediaStorageSmoke با ۱۷ بررسی موفق شدند. آزمون‌های `editorial-write-pacer` و `security-runner/safety` تعداد ۶/۶، و دو مجموعهٔ ایمنی FullStack تعداد ۱۱/۱۱ را گذراندند. `node --check` برای runnerهای CMS و analytics و `git diff --check` نیز موفق شدند.

**شواهد استک و محدودیت:** `PostgresSmoke` روی PostgreSQL 17 تازهٔ بدون volume در WSL، پورت 55432، با موفقیت ۱۲ migration را اعمال کرد. `ContentPersistenceSmoke` روی پایگاه تازهٔ مجزای PostgreSQL 17 در پورت 55433، fixtureهای ارتقا، هم‌زمانی و atomicity را گذراند. یک گزارش اجرای محلی پیشین در همین سند readiness API با ۲۰۰ را ثبت کرده است. در اجرای جاری، راه‌اندازی API با `Start-Process` توسط بررسی خودکار سیاست ابزار رد شد. در checkout جداگانهٔ Lifecycle یک راه‌اندازی foreground کوتاه فقط readiness را بررسی کرد و بلافاصله متوقف شد؛ هیچ گردش‌کار یا آزمون API/UI در آن اجرا نشد. API و Next.js به‌صورت یک استک جاری در checkout یکپارچه در دسترس نبودند، بنابراین `node tests/full-stack-integration.mjs`، `node tests/content-aggregate-api.mjs` و گردش‌کار مرورگر (ورود MFA، ذخیره و publish/unpublish از UI، و بررسی SSR/RSS/Sitemap قبل و بعد از تغییر در یک پردازش Next.js) اجرا نشدند. این تمایز را حفظ کنید: آزمون fixture و DB smoke به‌تنهایی پذیرش زندهٔ API/UI را ثابت نمی‌کنند.

**اولین مانع و معیارهای باز:** PostgreSQL 17 و آزمون‌های migration/persistence اکنون محلی تأیید شده‌اند؛ مانع اجرای FullStack و مرورگر، رد سیاست ابزار برای راه‌اندازی API در اجرای جاری است. در نتیجه MFA/BFF واقعی و publish/unpublish از UI در مرورگر روی همان استک هنوز اثبات نشده‌اند. CI سبز فقط به SHA مبنا تعلق دارد؛ این تغییرهای محلی همچنان CI منتسب به همان نسخه ندارند. هیچ commit، push، deploy، migration محیط واقعی یا تغییر secret انجام نشد. تغییرات پیشین `docs/ExecutionPlan.md` و `docs/EXECUTION_STATUS.md` حفظ و گزارش‌های جاری به‌روز شدند.

## بازبینی مستقل پس از اجرای هماهنگ‌شده

**وضعیت پذیرش همچنان باز است.** روی درخت کاری دارای اصلاح‌های Sitemap و RSS، build وب، آزمون‌های وب ۲۵/۲۵، regression ۵/۵ و آزمون رسانه ۱۷/۱۷ دوباره موفق شدند. PostgreSQL 17 از طریق Docker در WSL در دسترس بود. روی دو پایگاه تازه و جدا، `PostgresSmoke` هر ۱۲ migration را اعمال کرد و `ContentPersistenceSmoke` ارتقای داده‌های نمونه، هم‌زمانی، اتمیک بودن تغییرات و آزاد شدن قفل را تأیید کرد. API در محیط Testing به PostgreSQL وصل شد و `/health/ready` پاسخ ۲۰۰ داد.

راه‌اندازی Next.js با تنظیمات استک واقعی در اجرای محلی به دلیل رد فرمان توسط سیاست ابزار انجام نشد. بنابراین اجرای یکپارچهٔ محلی با وب واقعی و مسیر MFA، ذخیره، انتشار و لغو انتشار از UI در مرورگر همچنان باز است. [Validate #49365319703](https://github.com/sbeigi/PersonalWebsite/actions/runs/49365319703) هر دو job و stepهای PostgreSQL، FullStack و CMS/SSR را روی SHA مبنا `6b3aca1` گذرانده است. سه تغییر وب در درخت کاری هنوز CI همان نسخه را ندارند.

## پذیرش مرورگر — ۱۵ دسامبر ۲۰۲۶

روی مبنای پوش‌شدهٔ `9bed7a0` به‌همراه تغییر محلی JSON-LD صفحهٔ About، وب با Dockerfile مخزن، API در Testing و PostgreSQL 17 تازه روی loopback اجرا شدند. Chromium با نشست جداگانهٔ مالک و بازدیدکننده، ورود MFA، ایجاد پیش‌نویس از رابط مدیریت، انتقال به Review، انتشار، نمایش HTML فقط در زبان منتشرشده، ورود URL به RSS و Sitemap و حذف دوباره پس از لغو انتشار را در همان پردازش Next.js گذراند. انتشار و لغو انتشار از UI انجام شدند.

**پذیرش فاز ۱ بسته شد.** [Validate #49399360923](https://github.com/sbeigi/PersonalWebsite/actions/runs/49399360923) برای `9bed7a0` در هر دو job موفق شد. آزمون استک و آزمون اختصاصی CMS در CI، به‌همراه پذیرش UI در Chromium، موارد باز این فاز را پوشش دادند.

## ماتریس پذیرش

| شناسه | پیاده‌سازی و شواهد | نتیجهٔ اجرا | محدودیت |
| --- | --- | --- | --- |
| A | ورود با MFA واقعی و خواندن CMS در `tests/content-aggregate-api.mjs` | در مسیر HTTP اولیه قبول | مسیر BFF متصل به نشست MFA در CI تعریف شده است |
| B | رد عملیات مدیریت برای Anonymous و Reader در runner | در مسیر HTTP اولیه قبول | — |
| C | CRUD دسته، برچسب و مجموعه، Location، نام‌ها و pagination در runner | در مسیر HTTP اولیه قبول | اجرای نهایی پس از تغییرات snapshot در جریان است |
| D | فرادادهٔ مقاله، پیوند، تصویر و محتوای مرتبط در `tests/f1-cms-acceptance.mjs` | قبول روی API و PostgreSQL 17 | — |
| E | سه ترجمه با انتشار مستقل | قبول روی API و PostgreSQL 17 | — |
| F | پنهان ماندن Draft و Review | قبول روی API و PostgreSQL 17 | — |
| G | انتشار یک ترجمه، HTML مسیر عمومی بدون بیلد | انتشار API قبول. اجرای SSR با API واقعی متوقف شد | ابزار فرمان اجرای محلی Next.js را رد کرد |
| H | عدم نمایش ترجمه‌ها و محتوای مرتبط منتشرنشده | قبول روی API و PostgreSQL 17 | — |
| I | رد تغییر taxonomy و انتساب مشترک در وضعیت انتشار | در مسیر HTTP اولیه قبول | بازآزمایی نهایی در جریان است |
| J | لغو انتشار و بی‌اعتبارسازی Review | در مسیر HTTP اولیه قبول | بازآزمایی نهایی در جریان است |
| K | ذخیرهٔ Home/About، ترتیب و HTML عمومی | ذخیره، ترتیب و API عمومی قبول روی PostgreSQL 17 | HTML روی استک واقعی اجرا نشده است |
| L | ساخت و انتشار Project ساختاریافته | ذخیره و انتشار API قبول روی PostgreSQL 17 | HTML روی استک واقعی اجرا نشده است |
| M | متادیتا و دانلود Resource | قبول روی API و PostgreSQL 17، شامل دانلود مجاز و رد فایل خصوصی | HTML روی استک واقعی اجرا نشده است |
| N | رد نسخه‌های منقضی locale، هویت و taxonomy | در مسیر HTTP اولیه قبول | بازآزمایی نهایی در جریان است |
| O | بازیابی snapshot ساختاریافته به Draft | قبول روی API و PostgreSQL 17 | — |
| P | بازیابی snapshot قدیمی و حفظ فیلدهای جدید | قبول روی API و PostgreSQL 17 | — |
| Q | عملیات هم‌زمان انتشار و تغییر/حذف taxonomy | آزمون HTTP مستقیم در جریان است | تست لایهٔ persistence رقابت قفل و انتشار/انتساب را قبلاً گذرانده است |
| R | rollback تغییر ناموفق و بررسی رابطه/تاریخچه | مراحل اولیهٔ تغییر About پس از شناسهٔ نامعتبر بازگردانده شد و تاریخچه ثابت ماند | شواهد ممیزی را جدا از بررسی وضعیت HTTP ثبت کنید |
| S | رد تصویر و دریافت فایل غیرعمومی | رد تصویر خصوصی هنگام انتخاب جلد، رد دریافت تصویر خصوصی/آرشیوی و فایل خصوصی منبع روی PostgreSQL 17 قبول | — |
| T | pagination، فیلتر و ترتیب پایدار | قبول روی API و PostgreSQL 17 | آزمون وب عبور از ۱۰۰ ردیف با fixture گذشت |
| U | RSS و Sitemap پس از تغییر محتوا | قرارداد با fixture بررسی شده است | اجرای واقعی پس از تغییر CMS در CI تعریف شده است |
| V | allowlist، پیش‌شرط‌ها، CSRF و regressions | آزمون‌های وب و امنیت اولیه قبول | BFF روی استک واقعی اجرا نشده است |

## وضعیت جریان‌های کاری

| جریان | وضعیت |
| --- | --- |
| F1.1 | مدل موجود حفظ شد. ۱۲ migration و ارتقای نمونهٔ F0/F1.1A روی PostgreSQL 17 بررسی شد |
| F1.2 | taxonomy، فرادادهٔ مقاله، API ساختاریافته، بخش عمدهٔ مسیر HTTP و بازیابی اجرا شد. بررسی نهایی رقابت‌ها و تغییرهای بازبینی در جریان است |
| F1.3 | فرم‌های CMS و BFF پیاده‌سازی شد و fixture وب گذشت. کار با فرم‌ها در مرورگر متصل به API واقعی بررسی نشده است |
| F1.4 | قالب‌ها به قرارداد CMS متصل شدند. تست‌های fixture مدیریت ۴۰۴/۵۰۳، انتشار بدون بیلد و عبور از ۱۰۰ مورد را بررسی کردند. SSR و مرورگر روی استک واقعی اجرا نشده‌اند |
| F1.5 | اجرای مستقیم HTTP واقعی پیش می‌رود. شواهد GitHub Actions، SSR/BFF واقعی و بررسی مرورگر برای پذیرش نهایی باز هستند |

## یافته‌های F1-A11 تا F1-A17

تغییرهای taxonomy شامل فیلتر در PostgreSQL، Location قابل مسیریابی، اعتبارسنجی و یکتایی بر اساس زبان، نگهداری ترجمه‌های موجود به‌هنگام ویرایش، snapshot سازگار در خواندن، نگاشت خطاهای شناخته‌شده و کنترل سرریز pagination است. سه نوع taxonomy با API واقعی بررسی شده‌اند. آزمون نهایی و بازبینی مستقل معیار بستن یافته‌ها هستند.

## وضعیت آغازین بررسی

| بررسی | نتیجهٔ مشاهده‌شده |
| --- | --- |
| `dotnet restore apps/api/PersonalBranding.Api.csproj` و build | کد خروجی ۰. build نهایی API بدون هشدار و خطا |
| `dotnet run --project tests/PostgresSmoke/PostgresSmoke.csproj` | کد خروجی ۰. بررسی مدل EF و اعمال ۱۲ migration روی PostgreSQL 17 خالی |
| `dotnet run --project tests/ContentPersistenceSmoke/ContentPersistenceSmoke.csproj` | کد خروجی ۰. ارتقای F0 و F1.1A، قیود، تراکنش و پایداری قفل |
| `dotnet ef migrations has-pending-model-changes ...` | کد خروجی ۱ به دلیل نصب نبودن CLI. بررسی مدل توسط PostgresSmoke اجرا شد |
| `dotnet list apps/api/PersonalBranding.Api.csproj package --vulnerable --include-transitive` | کد خروجی ۰. آسیب‌پذیری گزارش نشد |
| EmailAdapterSmoke و MediaStorageSmoke | کد خروجی ۰. ۱۰ بررسی گروهی ایمیل با handler درون‌پردازه‌ای و ۱۷ بررسی رسانه |
| تست‌های ایمنی Node و scheduler | ۱۵ بررسی ایمنی و یک بررسی زمان‌بندی، کد خروجی ۰ |
| `npm ci`، `npm run build`، `npm run lint`، `npm run typecheck`، `npm audit --omit=dev` | کد خروجی ۰ در اولین بیلد F1. npm آسیب‌پذیری گزارش نکرد |
| `npm test` و `npm run test:regression` | به‌ترتیب ۲۴/۲۴ و ۵/۵ پیش از آخرین بازبینی عامل وب. آزمون‌ها از fixture وب استفاده می‌کنند |
| اجرای کامل PostgreSQL ← API ← Next.js | runner تا نخستین SSR پیش رفت و با `ECONNREFUSED 127.0.0.1:3189` ایستاد. سیاست ابزار فرمان شروع مستقیم Next.js با محیط API واقعی را رد کرد |
| GitHub Actions | اجرای ۴۸۵۷۱۲۹۱۳۹۶ طبق شواهد ارائه‌شده در ورودی، در taxonomy با HTTP 429 شکست خورده بود. زمان‌بندی اصلاح شد و روی API واقعی عبور کرد. CI نسخهٔ جدید اجرا نشده است |

تأیید نهایی F1 به بازبینی مستقل و شواهد اجرای CI وابسته است. گزارش از اجرای محلی و آزمایشی استفاده می‌کند.
