# Personal Branding API

## Local configuration

The API requires `ConnectionStrings__Database`. Schema updates are opt-in through `Database__MigrateOnStartup=true`; this runs EF migrations at startup. Do not enable it against a database whose migration state or ownership is unknown. In Production, `Security__DataProtectionKeysPath` must name an absolute, writable persistent directory outside the web root, and `Security__DataProtectionCertificatePath` plus its injected password must protect keys at rest; startup fails if any are missing or unreadable. The Compose API image prepares `/var/lib/personalbranding/dpkeys` and `/var/lib/personalbranding/media` for its non-root UID; mount persistent volumes there. Data Protection keys protect auth cookies, preview tokens and encrypted outbox recipient/token data, so losing the key ring invalidates sessions and makes queued bearer tokens unreadable.

`BootstrapAdmin__Username`, `BootstrapAdmin__Email`, and `BootstrapAdmin__Password` are an optional one-time local bootstrap. Bootstrap also requires opt-in migrations, creates only a new account, and never promotes an existing reader. The new administrator must enroll TOTP before any protected admin endpoint works.

All unsafe `/api/v1` requests require a token from `GET /api/v1/auth/csrf` in `X-CSRF-TOKEN` and the returned `pb.csrf` cookie. Browser requests with an `Origin` header must match the API origin or `Security__AllowedOrigins`. The application session cookie is `HttpOnly`, `SameSite=Lax`, and `Secure` by default. Direct HTTP cookie support is available only with `Security__AllowInsecureLoopbackCookies=true` in Development or Testing and only for loopback requests. Compose Development may set `Security__AllowInsecureLoopbackCookies=true` for local HTTP cookies and `Security__AllowInsecureTrustedProxyHttp=true` for the BFF proxy; the latter requires an exact trusted proxy IP and API host. These settings are local-only; Production continues to require HTTPS and Secure cookies. Production rejects HTTP and requires explicit non-wildcard `AllowedHosts`.

## Security and delivery configuration

- Production CAPTCHA requires `Captcha__TurnstileSecret` and `Captcha__ExpectedHostname`; provider failures, missing settings, invalid responses and replayed tokens fail closed. Development/test token verification is available only in its matching nonproduction environment and requires its explicit opt-in setting.
- Production uploads require one registered `IUploadScanner`; otherwise upload requests fail closed. `Media__StorageRoot` must be an absolute directory outside the web root. Per-file and per-user limits are configurable.
- No live email provider is configured. Identity and newsletter messages are persisted with encrypted outbox recipients and payloads; API responses identify delivery as `not-configured`. `ITransactionalEmailDeliveryAdapter` is a provider seam; its default implementation reports `NotConfigured` and sends nothing. The optional local/test mailbox worker stores test messages in PostgreSQL and sends no external messages.
- Local mailbox inspection is exposed only by `/api/v1/auth/dev-mail` in Development or Testing when `Development__EnableMailInspection=true` and the client is loopback. It decrypts message tokens for local testing and must not be exposed through a public proxy.
- Reader roles are never self-assignable. Admin MFA controls content, newsletter and contact operations. Admins or Moderators with a server-verified MFA session can moderate comments.

## Implemented API route groups

Routes are versioned under `/api/v1`. Authentication/profile, localized content/revisions/private preview, media, CAPTCHA-verified discussions/moderation, newsletter consent, contact inbox and notification preferences are implemented. Public content and comments are `no-store`; content and comments are visible only in the requested locale while published/approved. Content body fields are plain text; render them as text, never as trusted HTML.

The API does not currently include a live email provider, an upload scanner implementation, production database test evidence, or a public deployment configuration. PostgreSQL migration application and database-backed journeys remain unverified until an isolated disposable PostgreSQL service is authorized and available.
