# Local development and operations

This runbook covers the local Docker Compose stack and the isolated backup/restore exercise recorded below. It is not a production deployment guide. Never point test or restore commands at owner or production data. Check `EXECUTION_STATUS.md` and `RELEASE_READINESS.md` for the release decision.

## Prerequisites

For the Compose stack, Docker Engine with Compose v2 and WSL access are required. Node.js 22, npm, and the .NET 10 SDK are needed for host-side web/API development and test runners. No database or service credentials are provided by this repository; set a disposable local-only password in the current shell. Keep the published ports loopback-only.

## Frontend

```powershell
Set-Location apps/web
npm ci
npm run build
npm test
npm run dev
```

The HTTP smoke tests require a build first. Local routes are under `/fa`, `/en` and `/tr`. Content that is not published in the requested locale must not be made public as a fallback.

## Start a fresh local stack

From PowerShell at the repository root, provide a disposable password and run the commands through WSL (the verified Compose client was inside WSL):

```powershell
$env:LOCAL_DB_PASSWORD = '<disposable-local-password>'
$env:LOCAL_SUBNET = '172.31.214.0/24' # choose a subnet unused by existing Docker networks
$env:LOCAL_WEB_IP = '172.31.214.10'
$env:LOCAL_API_IP = '172.31.214.20'
wsl.exe -e sh -lc "cd /mnt/s/Projects/PersonalWebsite && LOCAL_DB_PASSWORD='$env:LOCAL_DB_PASSWORD' LOCAL_SUBNET='$env:LOCAL_SUBNET' LOCAL_WEB_IP='$env:LOCAL_WEB_IP' LOCAL_API_IP='$env:LOCAL_API_IP' docker compose -p personalwebsite-local config --quiet"
wsl.exe -e sh -lc "cd /mnt/s/Projects/PersonalWebsite && LOCAL_DB_PASSWORD='$env:LOCAL_DB_PASSWORD' LOCAL_SUBNET='$env:LOCAL_SUBNET' LOCAL_WEB_IP='$env:LOCAL_WEB_IP' LOCAL_API_IP='$env:LOCAL_API_IP' DATABASE_MIGRATE_ON_STARTUP=true docker compose -p personalwebsite-local up --build -d"
wsl.exe -e sh -lc "curl -f http://127.0.0.1:5187/health/live && curl -f http://127.0.0.1:5187/health/ready && curl -f http://127.0.0.1:3187/en"
```

Use a fresh database before setting `DATABASE_MIGRATE_ON_STARTUP=true`. For an already initialized local database, omit it; the Compose default is `false`. The ports are database `54329`, API `5187`, and web `3187`, all bound to `127.0.0.1`. Select a different available subnet if Docker already has an overlapping network. If the repository is mounted elsewhere in WSL, adjust `/mnt/s/Projects/PersonalWebsite` accordingly.

`/health/live` checks the process; `/health/ready` checks its configured database. A `200` from readiness after migrations is the database connectivity signal. Do not start a Production deployment from this Development stack.

## Stop and rollback

Stop only the intended Compose project:

```powershell
wsl.exe -e sh -lc "cd /mnt/s/Projects/PersonalWebsite && LOCAL_DB_PASSWORD='$env:LOCAL_DB_PASSWORD' LOCAL_SUBNET='$env:LOCAL_SUBNET' LOCAL_WEB_IP='$env:LOCAL_WEB_IP' LOCAL_API_IP='$env:LOCAL_API_IP' docker compose -p personalwebsite-local down"
```

`down` preserves the named database, media, and Data Protection key volumes. Do not add `-v` for a normal stop or code update. For a disposable test project that must be removed, first inspect `docker compose -p <exact-project> ps -a` and `docker volume ls`; remove only resources carrying that exact project prefix. Before a schema change on a local database, retain a verified backup and rehearse restore to a distinct test database.

## Database backup and independent restore

The following pattern uses a custom-format PostgreSQL dump. Replace project, service/container, volume and database names only after checking them. The target must be a fresh disposable PostgreSQL instance with its own volume; never restore over the source.

```sh
docker compose -p personalwebsite-local exec -T database \
  pg_dump -U personalbranding -Fc -d personalbranding > /tmp/personalbranding.dump
sha256sum /tmp/personalbranding.dump
pg_restore --list /tmp/personalbranding.dump

docker volume create personalwebsite-restore-postgres
docker run -d --name personalwebsite-restore-db \
  -e POSTGRES_DB=personalbranding -e POSTGRES_USER=personalbranding \
  -e POSTGRES_PASSWORD="$LOCAL_DB_PASSWORD" \
  -v personalwebsite-restore-postgres:/var/lib/postgresql/data postgres:17
docker cp /tmp/personalbranding.dump personalwebsite-restore-db:/tmp/personalbranding.dump
docker exec personalwebsite-restore-db pg_restore -U personalbranding \
  --no-owner --no-privileges -d personalbranding /tmp/personalbranding.dump
docker exec personalwebsite-restore-db pg_isready -U personalbranding -d personalbranding
```

For a complete application restore, snapshot and restore `local_media` and `local_api_keys` as separate archives too. First verify the volume names with `docker volume ls`; the names below assume Compose project `personalwebsite-local` and target project `personalwebsite-restore`:

```sh
mkdir -p .local-backups
docker run --rm -v personalwebsite-local_local_media:/source:ro \
  -v "$PWD/.local-backups:/backup" postgres:17 \
  bash -lc 'tar --numeric-owner -czf /backup/media.tar.gz -C /source .'
docker run --rm -v personalwebsite-local_local_api_keys:/source:ro \
  -v "$PWD/.local-backups:/backup" postgres:17 \
  bash -lc 'tar --numeric-owner -czf /backup/api-keys.tar.gz -C /source .'
sha256sum .local-backups/media.tar.gz .local-backups/api-keys.tar.gz

docker volume create personalwebsite-restore_local_media
docker volume create personalwebsite-restore_local_api_keys
docker run --rm -v personalwebsite-restore_local_media:/target \
  -v "$PWD/.local-backups:/backup:ro" postgres:17 \
  bash -lc 'tar --numeric-owner -xzf /backup/media.tar.gz -C /target'
docker run --rm -v personalwebsite-restore_local_api_keys:/target \
  -v "$PWD/.local-backups:/backup:ro" postgres:17 \
  bash -lc 'tar --numeric-owner -xzf /backup/api-keys.tar.gz -C /target'
```

The helper container runs as root to preserve source ownership and mode bits; the restored API image reads its volumes as its non-root UID (1654 in the current image). Configure the restored API with `Media__StorageRoot=/var/lib/personalbranding/media` and `Security__DataProtectionKeysPath=/var/lib/personalbranding/dpkeys`, mounting the target volumes at those paths. Data Protection keys protect authentication cookies, preview tokens and encrypted outbox data. Losing the key ring invalidates existing cookies and makes queued encrypted values unreadable. In Production, configure the documented certificate-based key-at-rest protection before storing real keys; the Development compose run used here emits the expected warning that its local test key is not encrypted at rest.

After restoring, point an API instance at the target database and restored media/key paths, then verify readiness, a published content route, a known media download and (when restoring the key ring) an existing test session. A healthy target database alone does not prove application restore.

## Verification record (2026-12-15 local run)

- `docker info`: Docker 29.7.2, Ubuntu 26.04.1 under WSL. `postgres:17` resolved to PostgreSQL 17.12. Compose config validated. Fresh project `personalwebsite-phase3-ops` used subnet `172.31.214.0/24` and loopback ports 54329/5187/3187; its volumes were `personalwebsite-phase3-ops_local_postgres`, `..._local_media`, and `..._local_api_keys`.
- `docker compose ... up --build -d` built the web and API images; on the fresh database, startup migration completed through `TaxonomyConcurrency`. DB healthcheck became healthy; `/health/live`, `/health/ready`, and `/en` returned 200.
- A separate disposable database `personalbranding_test` was created and migrated with `dotnet ef database update --connection ...`. `dotnet run --project tests/FullStackSmoke/FullStackSmoke.csproj` seeded a published Article and confirmed a synthetic test reader. Its published API route returned 200 and the expected body marker. A 35-byte PDF test fixture and metadata row in the same disposable DB returned 200 from the public media route.
- Restarted the test API and verified the database article, media bytes, and signed-in test session still worked. The session's `/api/v1/auth/me` returned 200 after restart.
- `pg_dump -Fc` of `personalbranding_test` produced an 80 KiB archive with SHA-256 `c25a6dedce1425e13f55d2667eea6332cf7e100f26bb163a9b3001ccde66c076`; `pg_restore --list` reported 197 table-of-contents entries. Restored it to a second, fresh PostgreSQL 17.12 instance on loopback port 54330 and a separate volume. The restored API used separate restored media/key volumes. Checksums for the restored PDF and Data Protection XML matched the snapshots; the previous session cookie authenticated after restore, the published article API route returned 200, the PDF download returned the same 35 bytes, and Next.js SSR at `/en/articles/f0-integration-31b63c6ad623` returned 200 with the body marker. A fresh CSRF-backed request returned 202 with `delivery: not-configured`; no external email was sent.
- During this run Docker stopped all running containers at once, including unrelated pre-existing services, at `2026-12-14T22:04:16Z` (Docker inspect timestamps). The test volumes remained intact. Restarting only the named Phase 3 project restored readiness and data. This is an observed host/engine interruption, not a Compose recovery guarantee.

### Scope and rollback limits

All accounts, content, media, passwords and key material in this exercise were synthetic. The media row was a test fixture inserted into the disposable database rather than an admin-upload workflow. The key ring was from Development and was not encrypted at rest. No production certificate, production backup, live mail/SMS provider, real account, external publishing, or public deployment was tested. The restore target used a distinct test database instance and volumes; keep that separation for future runs. To roll back, stop the exact test containers, retain any evidence needed, then remove only explicitly identified disposable test volumes. Production and owner data were not used or modified.

No administrative accounts, real mail provider, production secrets, CAPTCHA credentials or owner-approved publishing content are provisioned. Real delivery and public deployment require separate authorization.
