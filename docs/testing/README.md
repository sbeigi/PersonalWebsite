# Local test harness

This folder documents checks that can run against local services. The API now includes auth, content, admin and discussion routes; no actual PostgreSQL-backed journey has been run yet. A successful runner self-test is not evidence that an API route passed.

## PostgreSQL migration smoke (E1 foundation)

`tests/PostgresSmoke` is an executable .NET check. It first rejects a model that has changes missing from the latest migration snapshot, then applies registered EF migrations to a newly created empty database, verifies that all registered migrations are recorded, and checks for the content tables. It refuses a non-loopback host, connection pooling, a database name other than `personalbranding_test`, or any existing public tables. It never drops data or rolls migrations back.

Start a disposable PostgreSQL 17 container with no persistent volume in terminal 1:

```powershell
docker run --rm --name personalwebsite-pg-test -e POSTGRES_DB=personalbranding_test -e POSTGRES_USER=personalbranding -e POSTGRES_PASSWORD=local-only-test -p 127.0.0.1:55432:5432 postgres:17
```

The container writes only to its temporary writable layer. Stop it with Ctrl+C after testing; `--rm` removes that container. Do not add a host or named volume. In terminal 2, from the repository root:

```powershell
$env:TEST_DATABASE_CONNECTION = 'Host=127.0.0.1;Port=55432;Database=personalbranding_test;Username=personalbranding;Password=local-only-test;Pooling=false'
dotnet run --project tests/PostgresSmoke/PostgresSmoke.csproj
Remove-Item Env:TEST_DATABASE_CONNECTION
```

Expected success is a `PASS` line naming the migrations applied and confirming the schema tables, followed by a `LIMIT` line stating what the check does not cover. The test database must start empty; restart the disposable container for a fresh run. If Docker is unavailable, do not point this check at the Compose development database or any personal/production database. Report it as unrun.

## E1 feature gates still required

The routes exist, and the security runner includes representative journeys, but full fixture-backed execution remains outstanding. E1 is incomplete until the identity, workflow, CAPTCHA/replay, moderation, consent and migration journeys run against a disposable PostgreSQL database and failures are fixed. Do not treat the runner's self-tests as API security or E2E evidence.

### Current auth/admin/CSRF/CAPTCHA runner

`tests/security-runner/run.mjs` runs real HTTP probes against the local API. It refuses to start without `SECURITY_TEST_MODE=1`, `SECURITY_TEST_ENVIRONMENT=Testing`, a loopback HTTP URL with explicit port, and a successful API `GET /health/test-environment` response identifying `Testing`. It requires `captchaProviderConfigured: false` before CAPTCHA probes, so it cannot call Turnstile. In Testing, `Captcha:EnableTestVerifier=true` accepts only unique `test-captcha-<guid>` tokens; keep the Turnstile secret empty. Redirects are not followed; missing routes (404) and redirects are failures. A missing fixture is reported as failure, not a skipped check.

The full runner checks anonymous reader/admin denial, invalid login, CSRF rejection, reader role denial, invalid and replayed CAPTCHA, Pending moderation privacy, MFA enrollment/session revocation, Admin MFA access, Draft→Review→Published→Unpublish by locale, protected preview, and newsletter consent. It needs a verified reader, an Admin fixture with MFA initially disabled, and a published Article/Project UUID in the disposable test database. A successful valid CAPTCHA comment is rejected during moderation; the runner creates and archives its own content variants and writes one newsletter subscriber row. MFA enrollment changes the Admin fixture permanently. Use a fresh disposable database per run. Successful test logins create session/audit rows; the runner logs out and revokes surviving sessions in `finally`. Keep credentials only in the current PowerShell process.

For the explicitly scoped DB-independent subset, start the API under `ASPNETCORE_ENVIRONMENT=Testing` with a connection string that cannot connect (loopback port 1), migrations disabled, no external CAPTCHA secret, and loopback-only binding. `Security__AllowInsecureLoopbackCookies=true` permits HTTP cookies only on a loopback client/host; keep it confined to this local Testing process. In terminal 1, from the repository root:

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Testing'
$env:ASPNETCORE_URLS = 'http://127.0.0.1:5191'
$env:ConnectionStrings__Database = 'Host=127.0.0.1;Port=1;Database=never_connect;Username=test;Password=test;Timeout=1;Pooling=false'
$env:Database__MigrateOnStartup = 'false'
$env:Captcha__EnableTestVerifier = 'false'
$env:Security__AllowInsecureLoopbackCookies = 'true'
dotnet run --no-build --no-launch-profile --project apps/api/PersonalBranding.Api.csproj
```

In terminal 2, run:

```powershell
$env:SECURITY_TEST_MODE = '1'
$env:SECURITY_TEST_ENVIRONMENT = 'Testing'
$env:SECURITY_TEST_BASE_URL = 'http://127.0.0.1:5191/'
node tests/security-runner/run.mjs --no-db
Remove-Item Env:SECURITY_TEST_MODE, Env:SECURITY_TEST_ENVIRONMENT, Env:SECURITY_TEST_BASE_URL
```

This mode executes only anonymous reader denial, anonymous admin denial and missing-CSRF rejection; it reports invalid login, CAPTCHA/replay/moderation, MFA, CMS and newsletter journeys as `NOT RUN`. These do not count as passing. It still requires API test-environment attestation. Stop the API with Ctrl+C after the check; the port-1 database string is intentionally unreachable.

```powershell
$env:SECURITY_TEST_MODE = '1'
$env:SECURITY_TEST_ENVIRONMENT = 'Testing'
$env:SECURITY_TEST_BASE_URL = 'http://127.0.0.1:5187/'
$env:SECURITY_TEST_READER_USERNAME = '<verified disposable reader>'
$env:SECURITY_TEST_READER_PASSWORD = '<test-only password>'
$env:SECURITY_TEST_CONTENT_ID = '<published disposable content UUID>'
$env:SECURITY_TEST_LOCALE = 'en'
$env:SECURITY_TEST_MFA_ADMIN_USERNAME = '<verified disposable Admin with MFA disabled>'
$env:SECURITY_TEST_MFA_ADMIN_PASSWORD = '<test-only password>'
node tests/security-runner/run.mjs
Remove-Item Env:SECURITY_TEST_MODE, Env:SECURITY_TEST_ENVIRONMENT, Env:SECURITY_TEST_BASE_URL, Env:SECURITY_TEST_READER_USERNAME, Env:SECURITY_TEST_READER_PASSWORD, Env:SECURITY_TEST_CONTENT_ID, Env:SECURITY_TEST_LOCALE, Env:SECURITY_TEST_MFA_ADMIN_USERNAME, Env:SECURITY_TEST_MFA_ADMIN_PASSWORD
```

For full journeys, set `Captcha__EnableTestVerifier=true` in the API process, leave `Captcha:TurnstileSecret` unset, use a verified reader plus a published content fixture, and point the API at a disposable migrated PostgreSQL database. The MFA test leaves the Admin fixture with MFA enabled; recreate the disposable database before rerunning. When the API is started with a confirmed non-connectable test connection string, use `node tests/security-runner/run.mjs --no-db` for only the database-independent subset.

Self-tests use a local in-process HTTP stub only to validate runner guardrails and cookie/redirect handling; they do not count as API security results:

```powershell
node --test tests/security-runner/safety.test.mjs
```

### Recorded local evidence — 2026-11-21

- `node --check tests/security-runner/run.mjs`: passed.
- `node --test tests/security-runner/safety.test.mjs`: 4/4 passed.
- `dotnet build tests/PostgresSmoke/PostgresSmoke.csproj --no-restore`: passed with 0 warnings and 0 errors after the API test configuration fixes.
- Live API `--no-db` run under Testing, bound to `127.0.0.1:5191`, migrations off, and an intentionally unreachable DB at loopback port 1: **3 passed** (anonymous `/auth/me`, anonymous `/admin/comments`, missing CSRF); **0 failed**. Database-dependent identity, CAPTCHA/replay/moderation, MFA, CMS and newsletter journeys were **NOT RUN**. No database-backed query was made.
- PostgreSQL migration smoke, full database-backed journeys, backup/restore and production database readiness: **not run**. The API owner has generated migrations; the migration model still needs final stable verification before PostgreSQL acceptance.

## E2 evidence record

No browser, accessibility, performance, or multilingual SEO audit is asserted by this harness. When the frontend and admin flows stabilize, record actual browser/version, viewport (320/390/768/1024/1440), route/locale, keyboard and focus checks, accessibility/performance/SEO tool versions and scores, and defects fixed. Mark unavailable real-user Web Vitals as unmeasured. Do not claim WCAG 2.2 AA from an automated score alone.

## E3 local operations

`compose.yaml` is a development stack with a persistent named PostgreSQL volume. `docker compose down` retains that volume; do not use `docker compose down --volumes` unless the owner explicitly intends to erase the local Compose database. The disposable migration smoke above is separate. A real backup/restore test still requires a running PostgreSQL service and a separately named empty restore database; capture the exact `pg_dump`, `createdb`, `pg_restore`, readiness and application verification results before marking E3 complete. Never test restore over the source database.
