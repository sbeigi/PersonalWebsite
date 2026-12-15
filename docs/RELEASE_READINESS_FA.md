# فاز ۳ — بستهٔ محلی برای بازبینی مالک — ۱۵ دسامبر ۲۰۲۶

**مبنا:** `main` و `origin/main` روی `b31b217f5273ad29cf5e7cb933e03c00a4a10e4b`. هر دو job در [Validate #49402059115](https://github.com/sbeigi/PersonalWebsite/actions/runs/49402059115) روی همین SHA سبز شدند؛ شامل PostgreSQL 17، migration/persistence، FullStack و آزمون CMS با MFA/SSR و Analytics.

**تغییر محلی کاندید:** Home فارسی/انگلیسی/ترکی هنگام قطعی API حالت unavailable محلی‌شده، canonical امن و `noindex` را حفظ می‌کند؛ نام لینک هویت از متن قابل‌مشاهده گرفته می‌شود. build، lint، typecheck، تست وب ۳۳/۳۳، regression ۵/۵ و `git diff --check` موفق شدند. تغییرات هنوز commit یا push نشده‌اند و CI اختصاصی خودشان را ندارند.

| دروازه | نتیجه | شاهد و محدودیت |
| --- | --- | --- |
| CI نسخهٔ مبنا | موفق | هر دو job اجرای Validate #49402059115 موفق بودند؛ این نتیجه تغییر محلی را پوشش نمی‌دهد. |
| FullStack و CMS | موفق در CI | PostgreSQL 17، fixture، readiness API، گردش‌کار FullStack و CMS/MFA/SSR در CI گذشتند. |
| HTTP امنیتی محلی | موفق، محدود | `security-runner` شش سناریو را ۶/۶ گذراند؛ سه probe ساختگی تماس نیز موفق شد. ارسال واقعی انجام نشد. |
| build و تست وب | موفق | build تولیدی، lint، typecheck، وب ۳۳/۳۳ و regression ۵/۵. |
| مرورگر واکنش‌گرا | موفق، محدود | Chrome 158، تعداد ۱۳۵ مشاهده از ۲۷ URL در پنج عرض؛ overflow افقی نداشت. ۱۲ مشاهدهٔ پس از اصلاح نیز overflow نداشت. API در دسترس نبود و خطاهای ۵۰۳ پوشش محتوای منتشرشده نیستند. |
| صفحه‌کلید و axe | موفق، محدود | ده نمونهٔ Tab فوکوس قابل‌مشاهده داشتند. axe-core 4.14.1 در ۱۰ حالت نماینده violation پیدا نکرد؛ کنتراست در سه مورد به‌صورت خودکار کامل سنجیده نشد. reduced-motion فقط در CSS بررسی شد. |
| Lighthouse | اجرا نشد | CLI ابزار موجود نبود. |
| مرورگر با محتوای منتشرشده | اجرا نشد | سیاست اجرا شروع Next.js متصل به API fixture را مسدود کرد. شواهد HTTP/SSR در CI از شاهد مرورگر جدا هستند. |
| Compose تازه و readiness | موفق | استک WSL ایزوله؛ migration تمام شد و liveness، readiness و وب ۲۰۰ شدند. |
| backup و restore | موفق، دادهٔ ساختگی | dump پایگاه آزمایشی به PostgreSQL 17.12 تازه و جدا restore شد. API، SSR، PDF ساختگی و نشست تست با key ring بازیابی‌شده موفق شدند. |
| انتشار/ارسال Production | آماده نیست | ارسال واقعی، کلیدهای Production و حفاظت گواهی‌محور، تأیید محتوای عمومی، انتشار سایت و بازبینی نهایی خارج از این اجرا هستند. |

دستور startup، backup، restore و rollback در [راهنمای عملیات](OPERATIONS.md) است؛ شواهد و موارد باز در [وضعیت اجرا](EXECUTION_STATUS.md) ثبت شده‌اند. این سند انتشار عمومی را مجاز نمی‌کند.

---

# گزارش آمادگی انتشار — نسخه کاندیدایت محلية

**تاریخ:** ۲۰۲۶-۱۱-۲۲  
**شاخه:** `main` — SHA `0f9b191` — تغییرات ثبت نشده در شجرة کار  
**وضعیت:** نسخه کاندیدایت-local هنوز تکمیل نشده؛ تست‌های وابسته به پایگاه‌داده غیرفعال هستند. **انتشار عمومی مجاز نیست.**

## ویژگی‌های انجام‌شده و تاییدشده (با شواهد واقعی)

### ۱. فرانت‌اند Next.js (`apps/web`)
- `npm run build` — موفق
- `npm run lint` — موفق (۰ یाफته)
- `npm run typecheck` — موفق (۰ خطا)
- `npm test` — **۱۵/۱۵ موفق**: مسیریابی زبان، حالت RTL/LTR، کوکی تم، حالت noindex خالی، RSS/نقشه سایت/ربات، انتقال CSRF/منبع/If-Match از طریق BFF، محدودیت ۱ مگابایت JSON و ۲۶ مگابایت رسانه، بدنه چنک شده بزرگ‌تر از محدودیت → پاسخ **۴۱۳** بدون تماس با API بالادست
- رفع مشکل pencel BFF: وقتی `reader.cancel()` به دلیل exceeding limitation رد می‌شود، پاسخ همچنان **۴۱۳** است نه **۵۰۳** (`apps/web/src/app/api/backend/[...path]/route.ts:20`). تست رگریسیونی اضافه شد (`apps/web/tests/bff-overflow-regression.check.mjs`: ۵/۵ موفق).

### ۲. ابزار CDP برای تست مرورگر
- `tests/e2/cdp-audit.test.mjs` — **۲/۲ موفق** روی Chrome بدون سر (تأیید خود ابزار فقط، نه استعلام برنامه واقعی). خطای انتظار ribosome الخارجية تصحیح شد.

### ۳. API ASP.NET Core 10 (`apps/api`)
- `dotnet build --no-restore` — موفق، **۰ هشدار، ۰ خطا** (همانطور که `PostgresSmoke`، `EmailAdapterSmoke`، `MediaStorageSmoke` هم با موفقیت ساخته می‌شوند)
- `EmailAdapterSmoke` — **۱۰/۱۰ موفق** (ابزار جعلی HTTP، بدون شبکه؛ فقط تست جداگانه adaptation)
- `MediaStorageSmoke` — **۱۷/۱۷ موفق** (محدودیت streaming، JPG/PNG/WebP/PDF، هش، دسترسی عبور، scanner غایب/رد/خطا)
- `safety.test.mjs` — **۴/۴ موفق** (حفاظت‌های ابزار، جعبه کوکی، بیان وضعیت، عدم تقاطع provenances)

### ۴. ابزار امنیت در برابر API واقعی (محیط Testing، بدون پایگاه‌داده)
**۳ موفق، ۰ شکست، ۴ اجرا‌نشده** (نیاز به پایگاه‌داده)
- احراز هویت ناشناس `/auth/me` → ۴۰۱/۴۰۳
- دسترسی ناشناس `/admin/comments` → ۴۰۱/۴۰۳
- عدم CSRF → ۴۰۰ `csrf_validation_failed`

### ۵. استعلام مرورگر روی برنامه واقعی
CDP از طریق Chrome روی سرورproduction اجرا شد:
- **۱۰۵ نتیجه** (۳ زبان × ۷ مسیر × ۵ عرض): **۰ سطر افقی، ۰ درخواست مسدود‌شده خارجی**
- **۸۷ خطای کنسول**: همه ۵۰۳ از تماس BFF با API (API نمی‌تواند به پایگاه‌داده ب连د — محدودیت محیط، نه عیب فرانت‌اند)
- ناوبری کلیدبورد روی همه صفحات کار می‌کند

## مسدودها (انجام‌نشده)

### PostgreSQL — مسدود
- Docker Desktop استارت نمی‌شود («Docker Desktop is unable to start»)
- باینری PostgreSQL نصب نیست (`initdb`、`pg_ctl`、`psql`、`pg_dump` غایب)
- صفحه EDB کد ۴۰۳ بازگشت (محدودیت کشور)
- دایرکتوری قدیمی دسترسی ندارد و دست‌نشده‌اید
- هیچ داده‌ای تغییر نیافت
- اعمال migration، بکاپ/بازگردانی و تست‌های وابسته به پایگاه‌داده تا مرحله نهایی با پایگاه‌داده جدید و معزول postpon می‌شود

### تست‌های وابسته به پایگاه‌داده — اجرا‌نشده
- Rgression MFA/OTP دو-session
- انتشار/لغو انتشار CMS
- CAPTCHA/تکرار/مدیریت نظرات
- خبرنامه/تماس/دانلود منبع
- تست یکپارچه کامل

### استعلام کامل — انجام‌نشده
- استعلام مرورگر/RTL-LTR/responsive کامل
- WCAG ۲.۲ AA
- Lighthouse کارایی/سئو

### اعتبارنامه‌ها — غایب
- کلید Turnstile، ارائه‌دهنده ایمیل/پیامک (مانع انتشار است)

## دستورالعمل اجرای محلية

### فرانت‌اند
```powershell
Set-Location S:\Projects\PersonalWebsite\apps\web
npm ci
npm run build
npm run lint
npm run typecheck
npm test
npm run test:regression
```

### API (ساختن بدون پایگاه‌داده)
```powershell
dotnet build --no-restore apps/api/PersonalBranding.Api.csproj
dotnet run --project tests/EmailAdapterSmoke/EmailAdapterSmoke.csproj
dotnet run --project tests/MediaStorageSmoke/MediaStorageSmoke.csproj
node tests/security-runner/safety.test.mjs
```

### ابزار امنیت بدون پایگاه‌داده
ترمینال ۱:
```powershell
$env:ASPNETCORE_ENVIRONMENT='Testing'
$env:ASPNETCORE_URLS='http://127.0.0.1:5191'
$env:ConnectionStrings__Database='Host=127.0.0.1;Port=1;Database=never_connect;Username=test;Password=test;Timeout=1;Pooling=false'
$env:Database__MigrateOnStartup='false'
$env:Captcha__EnableTestVerifier='false'
$env:Security__AllowInsecureLoopbackCookies='true'
dotnet run --no-build --project apps/api/PersonalBranding.Api.csproj
```

ترمینال ۲:
```powershell
$env:SECURITY_TEST_MODE='1'
$env:SECURITY_TEST_ENVIRONMENT='Testing'
$env:SECURITY_TEST_BASE_URL='http://127.0.0.1:5191/'
node tests/security-runner/run.mjs --no-db
```

## موارد بازبینی مدیر (مالک)

۱. یک PostgreSQL جداگانه و معزول برای اجرای migration، تست‌های E1 امنیتی و بکاپ/بازگردانی تهیه کنید.
۲. اعتبارنامه‌های غایب: کلید Turnstile، ارائه‌دهنده ایمیل/پیامک (مانع انتشار است).
۳. تایید اصناف حرفه‌ای، محتوای ترجمه‌شده و لینک‌های تماس قبل از انتشار عمومی.
۴. بازبینی نهایی E4 و تایید انتشار توسط مالک.

**انتشار عمومی، پیامک/ایمیل حقیقی و تغییرات پایگاه‌داده تولیدی مجاز نیستند.**
