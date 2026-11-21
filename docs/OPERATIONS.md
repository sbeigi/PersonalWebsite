# Local development and operations (work in progress)

This runbook describes the current local foundation, not a production deployment. Never point these commands at existing or production data. The application is not yet a release candidate; see `EXECUTION_STATUS.md` and `RELEASE_READINESS.md`.

## Prerequisites

Node.js 22, npm, the .NET 10 SDK, and an isolated PostgreSQL instance are required. Docker Compose can provide the database and API when Docker Desktop is running. No database or service credentials are provided by this repository; create a disposable local-only password.

## Frontend

```powershell
Set-Location apps/web
npm ci
npm run build
npm test
npm run dev
```

The HTTP smoke tests require a build first. Local routes are under `/fa`, `/en` and `/tr`. Content that is not published in the requested locale must not be made public as a fallback.

## API and database

From the repository root, set `LOCAL_DB_PASSWORD` to a disposable value in the current shell and run `docker compose config --quiet` before starting Compose. The database port is bound to loopback. The stack, migration application and backup/restore have not been validated in this environment because Docker Desktop could not start; do not infer a successful database test from configuration validation. A future integrated run must explicitly test a fresh isolated database and an independent restore.

The API requires `ConnectionStrings__Database`. The endpoint `/health/live` checks process liveness and `/health/ready` reports whether its configured database is reachable. The initial migration exists; automatic migration is off by default. Restore the API tools from `apps/api` with `dotnet tool restore` and inspect migrations before applying them to an isolated database. Do not enable startup migrations on production or owner data without separate authorization.

No administrative accounts, real mail provider, production secrets, CAPTCHA credentials or owner-approved publishing content are provisioned. Real delivery and public deployment require separate authorization.
