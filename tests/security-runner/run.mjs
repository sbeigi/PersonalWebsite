import { apiRequest, CookieJar, readSecurityTarget, requireStatus } from "./safety.mjs";
import { createHmac, randomUUID } from "node:crypto";

const failures = [];
const passes = [];
const notRun = [];
let pendingCaptchaCommentId;

async function scenario(name, action) {
  try {
    await action();
    passes.push(name);
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push(name);
    console.error(`FAIL ${name}: ${error.message}`);
  }
}

async function getCsrf(baseUrl, jar) {
  const result = await apiRequest(baseUrl, "api/v1/auth/csrf", { jar });
  requireStatus(result, [200], "GET CSRF token");
  if (typeof result.body?.token !== "string" || result.body.token.length < 16) {
    throw new Error("CSRF response did not contain a usable token.");
  }
  if (!jar.header().includes("pb.csrf=")) throw new Error("CSRF response did not set the expected antiforgery cookie.");
  return result.body.token;
}

function assertPublicCommentFields(value) {
  if (Array.isArray(value)) {
    for (const item of value) assertPublicCommentFields(item);
    return;
  }
  if (!value || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value)) {
    if (["email", "userid", "username"].includes(key.toLowerCase())) throw new Error(`public comments response exposed private field '${key}'`);
    if (key.toLowerCase() === "status" && String(child).toLowerCase() === "pending") throw new Error("public comments response exposed a pending comment");
    assertPublicCommentFields(child);
  }
}

function decodeBase32(value) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = value.replace(/[=\s-]/g, "").toUpperCase();
  let buffer = 0;
  let bits = 0;
  const bytes = [];
  for (const character of clean) {
    const digit = alphabet.indexOf(character);
    if (digit < 0) throw new Error("TOTP fixture secret has invalid base32 encoding.");
    buffer = (buffer << 5) | digit;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return Buffer.from(bytes);
}

function totp(secret, timeMs = Date.now()) {
  const key = decodeBase32(secret);
  const counter = BigInt(Math.floor(timeMs / 30_000));
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(counter);
  const digest = createHmac("sha1", key).update(message).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary = ((digest[offset] & 0x7f) << 24) | ((digest[offset + 1] & 0xff) << 16) | ((digest[offset + 2] & 0xff) << 8) | (digest[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, "0");
}

function contentRequest(locale, slug, status) {
  return { kind: "Article", locale, slug, status, title: "Disposable security test content", summary: "Test-only content.", body: "Test-only code List<string> and <script>alert(1)</script>.", seoTitle: "Security test", seoDescription: "Disposable test record." };
}

async function runContentWorkflow(baseUrl, jar, csrf) {
  const idSlug = randomUUID().replaceAll("-", "").slice(0, 16);
  const enSlug = `qa-test-en-${idSlug}`;
  const faSlug = `qa-test-fa-${idSlug}`;
  const create = await apiRequest(baseUrl, "api/v1/content", { jar, method: "POST", headers: { "X-CSRF-TOKEN": csrf }, json: contentRequest("en", enSlug, "Draft") });
  requireStatus(create, [201], "create Draft article");
  const contentId = create.body?.id;
  let enVersion = create.body?.version;
  if (!contentId || !enVersion) throw new Error("Content create response omitted id/version.");

  const mismatch = await apiRequest(baseUrl, `api/v1/content/${contentId}/en`, { jar, method: "PUT", headers: { "X-CSRF-TOKEN": csrf, "If-Match": `"${enVersion}"` }, json: { ...contentRequest("en", enSlug, "Draft"), kind: "Project" } });
  requireStatus(mismatch, [400], "reject content kind mismatch on edit");
  if (mismatch.body?.error !== "content_kind_mismatch") throw new Error("Content kind mismatch was not identified.");

  const translation = await apiRequest(baseUrl, `api/v1/content/${contentId}/fa`, { jar, method: "POST", headers: { "X-CSRF-TOKEN": csrf }, json: contentRequest("fa", faSlug, "Draft") });
  requireStatus(translation, [201], "create independent fa translation");
  let faVersion = translation.body?.version;
  if (!faVersion) throw new Error("Translation create response omitted version.");

  requireStatus(await apiRequest(baseUrl, `api/v1/public/article/en/${enSlug}`), [404], "Draft is absent from public reads");
  const draftList = await apiRequest(baseUrl, "api/v1/public/article/en");
  requireStatus(draftList, [200], "public article list while Draft");
  if (draftList.body?.items?.some((item) => item.slug === enSlug)) throw new Error("Draft appeared in the public article list.");

  const review = await apiRequest(baseUrl, `api/v1/content/${contentId}/en`, { jar, method: "PUT", headers: { "X-CSRF-TOKEN": csrf, "If-Match": `"${enVersion}"` }, json: contentRequest("en", enSlug, "Review") });
  requireStatus(review, [200], "Draft to Review transition");
  enVersion = review.body?.version;
  const previewToken = await apiRequest(baseUrl, `api/v1/content/${contentId}/en/preview-token`, { jar, method: "POST", headers: { "X-CSRF-TOKEN": csrf }, json: {} });
  requireStatus(previewToken, [200], "Admin creates expiring preview token");
  if (!previewToken.body?.token || previewToken.headers.get("cache-control") !== "no-store" || previewToken.headers.get("referrer-policy") !== "no-referrer") throw new Error("Preview token response is missing token or safe response headers.");
  const preview = await apiRequest(baseUrl, `api/v1/preview/${contentId}/en?token=${encodeURIComponent(previewToken.body.token)}`);
  requireStatus(preview, [200], "authorized bearer preview");
  if (preview.body?.preview !== true || preview.body?.status !== "Review" || preview.headers.get("cache-control") !== "no-store") throw new Error("Preview response did not return the protected Review content with no-store.");
  if (preview.body?.body !== contentRequest("en", enSlug, "Review").body) throw new Error("Preview did not preserve plain-text source including generic type syntax.");
  requireStatus(await apiRequest(baseUrl, `api/v1/preview/${contentId}/fa?token=${encodeURIComponent(previewToken.body.token)}`), [404], "preview token is bound to locale");

  const publish = await apiRequest(baseUrl, `api/v1/content/${contentId}/en/publish`, { jar, method: "POST", headers: { "X-CSRF-TOKEN": csrf, "If-Match": `"${enVersion}"` }, json: {} });
  requireStatus(publish, [200], "Review to Published transition");
  enVersion = publish.body?.version;
  requireStatus(await apiRequest(baseUrl, `api/v1/public/article/en/${enSlug}`), [200], "published English article is public");
  requireStatus(await apiRequest(baseUrl, `api/v1/public/article/fa/${enSlug}`), [404], "English slug is not served from fa locale");
  const faPublic = await apiRequest(baseUrl, "api/v1/public/article/fa");
  requireStatus(faPublic, [200], "fa public list");
  if (faPublic.body?.items?.some((item) => item.slug === enSlug)) throw new Error("English slug leaked into the fa public list.");

  const unpublish = await apiRequest(baseUrl, `api/v1/content/${contentId}/en/unpublish`, { jar, method: "POST", headers: { "X-CSRF-TOKEN": csrf, "If-Match": `"${enVersion}"` }, json: {} });
  requireStatus(unpublish, [200], "Published to Review unpublish transition");
  enVersion = unpublish.body?.version;
  requireStatus(await apiRequest(baseUrl, `api/v1/public/article/en/${enSlug}`), [404], "unpublished article is absent from public reads");
  const enPublic = await apiRequest(baseUrl, "api/v1/public/article/en");
  requireStatus(enPublic, [200], "English public list after unpublish");
  if (enPublic.body?.items?.some((item) => item.slug === enSlug)) throw new Error("Unpublished article remained in public list.");

  for (const [locale, version] of [["en", enVersion], ["fa", faVersion]]) {
    const archived = await apiRequest(baseUrl, `api/v1/content/${contentId}/${locale}/archive`, { jar, method: "POST", headers: { "X-CSRF-TOKEN": csrf, "If-Match": `"${version}"` }, json: {} });
    requireStatus(archived, [200], `archive test ${locale} variant`);
  }
}

async function runNewsletterConsent(baseUrl, jar, csrf) {
  const email = `qa-newsletter-${randomUUID()}@example.invalid`;
  const baseBody = { email, captchaToken: "invalid-security-probe-token" };
  const noConsent = await apiRequest(baseUrl, "api/v1/newsletter/subscribe", { jar, method: "POST", headers: { "X-CSRF-TOKEN": csrf }, json: { ...baseBody, consent: false } });
  requireStatus(noConsent, [400], "newsletter subscription without consent");
  if (noConsent.body?.error !== "explicit_consent_required") throw new Error("Newsletter did not identify missing explicit consent.");

  const invalidCaptcha = await apiRequest(baseUrl, "api/v1/newsletter/subscribe", { jar, method: "POST", headers: { "X-CSRF-TOKEN": csrf }, json: { ...baseBody, consent: true } });
  requireStatus(invalidCaptcha, [202], "newsletter invalid CAPTCHA generic response");
  if (invalidCaptcha.body?.delivery !== "not-configured") throw new Error("Newsletter invalid CAPTCHA response claimed a delivery state other than not-configured.");
  let list = await apiRequest(baseUrl, "api/v1/admin/newsletter", { jar });
  requireStatus(list, [200], "Admin newsletter list after rejected attempts");
  if (list.body?.some?.((row) => row.email === email) || list.body?.items?.some?.((row) => row.email === email)) throw new Error("A rejected newsletter attempt created a subscriber.");

  const token = `test-captcha-${randomUUID()}`;
  const consented = await apiRequest(baseUrl, "api/v1/newsletter/subscribe", { jar, method: "POST", headers: { "X-CSRF-TOKEN": csrf }, json: { email, consent: true, captchaToken: token } });
  requireStatus(consented, [202], "explicitly consented double-opt-in request");
  if (consented.body?.delivery !== "not-configured") throw new Error("Newsletter response claimed real delivery without a configured provider.");
  list = await apiRequest(baseUrl, "api/v1/admin/newsletter", { jar });
  requireStatus(list, [200], "Admin newsletter list after consent");
  const rows = Array.isArray(list.body) ? list.body : list.body?.items;
  const subscriber = rows?.find((row) => row.email === email);
  if (!subscriber || subscriber.confirmed !== false || subscriber.unsubscribed !== false || !subscriber.consentAt) throw new Error("Explicit consent was not persisted as an unconfirmed subscriber with a consent timestamp.");
}

async function main() {
  const noDbOnly = process.argv.slice(2).length === 1 && process.argv[2] === "--no-db";
  if (process.argv.slice(2).some((argument) => argument !== "--no-db") || process.argv.slice(2).length > 1) {
    console.error("Usage: node tests/security-runner/run.mjs [--no-db]");
    process.exitCode = 2;
    return;
  }
  let baseUrl;
  try {
    baseUrl = readSecurityTarget();
  } catch (error) {
    console.error(`BLOCKED: ${error.message}`);
    process.exitCode = 2;
    return;
  }

  try {
    const marker = await apiRequest(baseUrl, "health/test-environment");
    requireStatus(marker, [200], "Testing environment marker");
    if (marker.body?.environment !== "Testing") throw new Error("API did not attest ASPNETCORE_ENVIRONMENT=Testing.");
  } catch (error) {
    console.error(`BLOCKED before journeys: ${error.message}`);
    process.exitCode = 2;
    return;
  }

  await scenario("anonymous reader profile is denied", async () => {
    const result = await apiRequest(baseUrl, "api/v1/auth/me");
    requireStatus(result, [401, 403], "anonymous profile access");
  });

  await scenario("anonymous privileged content list is denied", async () => {
    const result = await apiRequest(baseUrl, "api/v1/admin/comments?status=Pending&page=1");
    requireStatus(result, [401, 403], "anonymous admin content access");
  });

  await scenario("missing CSRF header prevents password-recovery mutation", async () => {
    const jar = new CookieJar();
    await getCsrf(baseUrl, jar);
    const result = await apiRequest(baseUrl, "api/v1/auth/password/forgot", {
      jar,
      method: "POST",
      json: { email: "csrf-probe@invalid.example" }
    });
    requireStatus(result, [400], "missing CSRF token");
    if (result.body?.error !== "csrf_validation_failed") throw new Error("Response did not identify CSRF validation failure.");
  });

  if (noDbOnly) {
    notRun.push("invalid credentials (requires Identity database)", "CAPTCHA rejection/replay and pending moderation (requires verified reader and published content in disposable database)", "MFA enrollment/session revocation (requires an Admin fixture with MFA disabled in a disposable database)", "CMS lifecycle/locale and newsletter consent (requires disposable database fixtures)");
    for (const item of notRun) console.log(`NOT RUN (--no-db): ${item}`);
    console.log(`\nSummary (--no-db): ${passes.length} passed, ${failures.length} failed, ${notRun.length} not run.`);
    if (failures.length) process.exitCode = 1;
    return;
  }

  await scenario("invalid credentials do not authenticate", async () => {
    const jar = new CookieJar();
    const token = await getCsrf(baseUrl, jar);
    const result = await apiRequest(baseUrl, "api/v1/auth/login", {
      jar,
      method: "POST",
      headers: { "X-CSRF-TOKEN": token },
      json: { identifier: "__security_probe_account_that_must_not_exist__", password: "NotARealPassword!234" }
    });
    requireStatus(result, [401], "invalid login");
    if (result.body?.error !== "invalid_credentials") throw new Error("Invalid login response was not generic.");
    if (jar.header().includes("pb.session=")) throw new Error("Invalid login issued a session cookie.");
  });

  await scenario("CAPTCHA rejection for an authenticated reader", async () => {
    for (const name of ["SECURITY_TEST_READER_USERNAME", "SECURITY_TEST_READER_PASSWORD", "SECURITY_TEST_CONTENT_ID", "SECURITY_TEST_LOCALE"]) {
      if (!process.env[name]) throw new Error(`required disposable test fixture ${name} is not configured (check is not skipped)`);
    }
    const contentId = process.env.SECURITY_TEST_CONTENT_ID;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(contentId)) throw new Error("SECURITY_TEST_CONTENT_ID must be a UUID for an already-published test article.");
    const locale = process.env.SECURITY_TEST_LOCALE;
    if (!["fa", "en", "tr"].includes(locale)) throw new Error("SECURITY_TEST_LOCALE must be fa, en, or tr.");

    const marker = await apiRequest(baseUrl, "health/test-environment");
    if (marker.body?.captchaProviderConfigured !== false) throw new Error("refusing CAPTCHA probe unless the Testing API reports no external CAPTCHA provider configured");

    const jar = new CookieJar();
    let csrf = await getCsrf(baseUrl, jar);
    const login = await apiRequest(baseUrl, "api/v1/auth/login", {
      jar,
      method: "POST",
      headers: { "X-CSRF-TOKEN": csrf },
      json: { identifier: process.env.SECURITY_TEST_READER_USERNAME, password: process.env.SECURITY_TEST_READER_PASSWORD }
    });
    requireStatus(login, [200], "disposable reader login");
    if (login.body?.emailVerified !== true) throw new Error("CAPTCHA test fixture reader must have a verified email.");
    if ((login.body?.roles ?? []).some((role) => role === "Admin" || role === "Moderator")) throw new Error("CAPTCHA fixture must be a reader without privileged roles.");
    if (!jar.header().includes("pb.session=")) throw new Error("Successful fixture login did not issue the expected session cookie.");
    csrf = await getCsrf(baseUrl, jar);

    const readerAdminAttempt = await apiRequest(baseUrl, "api/v1/admin/comments?status=Pending&page=1", { jar });
    requireStatus(readerAdminAttempt, [403], "authenticated reader cannot access moderation admin route");

    try {
      const commentsPath = `api/v1/public/content/${contentId}/${locale}/comments?page=1`;
      const comments = await apiRequest(baseUrl, commentsPath, { jar });
      requireStatus(comments, [200], "public approved comments read");
      assertPublicCommentFields(comments.body);

      const rejected = await apiRequest(baseUrl, `api/v1/content/${contentId}/${locale}/comments`, {
        jar,
        method: "POST",
        headers: { "X-CSRF-TOKEN": csrf },
        json: { body: "security smoke probe", parentId: null, captchaToken: "invalid-security-probe-token" }
      });
      requireStatus(rejected, [400], "invalid CAPTCHA token");
      if (rejected.body?.error !== "captcha_failed") throw new Error("invalid CAPTCHA token was not rejected with captcha_failed.");

      const validTestToken = `test-captcha-${randomUUID()}`;
      const pending = await apiRequest(baseUrl, `api/v1/content/${contentId}/${locale}/comments`, {
        jar,
        method: "POST",
        headers: { "X-CSRF-TOKEN": csrf },
        json: { body: "Disposable pending moderation probe", parentId: null, captchaToken: validTestToken }
      });
      requireStatus(pending, [202], "server-verified test CAPTCHA creates pending comment");
      if (pending.body?.status !== "Pending" || typeof pending.body?.id !== "string") throw new Error("Comment submission did not return its pending moderation state.");
      pendingCaptchaCommentId = pending.body.id;

      const replay = await apiRequest(baseUrl, `api/v1/content/${contentId}/${locale}/comments`, {
        jar,
        method: "POST",
        headers: { "X-CSRF-TOKEN": csrf },
        json: { body: "Replay probe must not create a second comment", parentId: null, captchaToken: validTestToken }
      });
      requireStatus(replay, [400], "replayed CAPTCHA token rejected");
      if (replay.body?.error !== "captcha_replayed") throw new Error("Replayed test CAPTCHA did not return captcha_replayed.");

      const afterSubmit = await apiRequest(baseUrl, commentsPath);
      requireStatus(afterSubmit, [200], "public approved comments after pending submission");
      if (afterSubmit.body?.items?.some((item) => item.id === pendingCaptchaCommentId)) throw new Error("Pending comment appeared in public comments before moderation.");
    } finally {
      const logout = await apiRequest(baseUrl, "api/v1/auth/logout", {
        jar,
        method: "POST",
        headers: { "X-CSRF-TOKEN": csrf },
        json: {}
      });
      requireStatus(logout, [204], "disposable reader session cleanup");
    }
  });

  await scenario("MFA enrollment revokes old sessions and requires fresh MFA login", async () => {
    for (const name of ["SECURITY_TEST_MFA_ADMIN_USERNAME", "SECURITY_TEST_MFA_ADMIN_PASSWORD"]) {
      if (!process.env[name]) throw new Error(`required disposable Admin fixture ${name} is not configured (check is not skipped)`);
    }
    // The preceding reader and login checks share the API's per-IP one-minute auth limit.
    // Wait for that production-equivalent window rather than weakening the limiter.
    await new Promise((resolve) => setTimeout(resolve, 61_000));

    const first = new CookieJar();
    let firstCsrf = await getCsrf(baseUrl, first);
    const firstLogin = await apiRequest(baseUrl, "api/v1/auth/login", {
      jar: first,
      method: "POST",
      headers: { "X-CSRF-TOKEN": firstCsrf },
      json: { identifier: process.env.SECURITY_TEST_MFA_ADMIN_USERNAME, password: process.env.SECURITY_TEST_MFA_ADMIN_PASSWORD }
    });
    requireStatus(firstLogin, [200], "Admin fixture login with MFA disabled");
    if (firstLogin.body?.emailVerified !== true || !(firstLogin.body?.roles ?? []).includes("Admin")) throw new Error("MFA fixture must be a verified Admin account.");
    if (!first.header().includes("pb.session=")) throw new Error("Initial password login did not issue a session.");
    firstCsrf = await getCsrf(baseUrl, first);

    const second = new CookieJar();
    let secondCsrf = await getCsrf(baseUrl, second);
    const secondLogin = await apiRequest(baseUrl, "api/v1/auth/login", {
      jar: second,
      method: "POST",
      headers: { "X-CSRF-TOKEN": secondCsrf },
      json: { identifier: process.env.SECURITY_TEST_MFA_ADMIN_USERNAME, password: process.env.SECURITY_TEST_MFA_ADMIN_PASSWORD }
    });
    requireStatus(secondLogin, [200], "second password-only Admin session");
    if (!second.header().includes("pb.session=")) throw new Error("Second password login did not issue a session.");
    secondCsrf = await getCsrf(baseUrl, second);

    requireStatus(await apiRequest(baseUrl, "api/v1/admin/comments?status=Pending&page=1", { jar: first }), [403], "password-only Admin session cannot use MFA-protected moderation");

    let fresh = new CookieJar();
    try {
      const missingPassword = await apiRequest(baseUrl, "api/v1/auth/2fa/setup", {
        jar: first,
        method: "POST",
        headers: { "X-CSRF-TOKEN": firstCsrf },
        json: { currentPassword: "wrong-security-test-password" }
      });
      requireStatus(missingPassword, [401], "TOTP setup without current password");
      if (missingPassword.body?.sharedKey) throw new Error("TOTP setup exposed a key without current-password verification.");

      const setup = await apiRequest(baseUrl, "api/v1/auth/2fa/setup", {
        jar: first,
        method: "POST",
        headers: { "X-CSRF-TOKEN": firstCsrf },
        json: { currentPassword: process.env.SECURITY_TEST_MFA_ADMIN_PASSWORD }
      });
      requireStatus(setup, [200], "TOTP setup with current password");
      if (typeof setup.body?.sharedKey !== "string" || !setup.body.sharedKey) throw new Error("TOTP setup did not return a key for the in-memory fixture flow.");
      if (setup.headers.get("cache-control") !== "no-store") throw new Error("TOTP setup response must be no-store.");

      const enabled = await apiRequest(baseUrl, "api/v1/auth/2fa/enable", {
        jar: first,
        method: "POST",
        headers: { "X-CSRF-TOKEN": firstCsrf },
        json: { code: totp(setup.body.sharedKey) }
      });
      requireStatus(enabled, [200], "MFA enrollment");
      if (enabled.body?.reloginRequired !== true || !Array.isArray(enabled.body?.recoveryCodes) || enabled.body.recoveryCodes.length === 0) throw new Error("MFA enrollment did not require re-login and return one-time recovery codes.");
      if (first.header().includes("pb.session=")) throw new Error("MFA enrollment did not clear its pre-MFA session cookie.");

      const oldProfile = await apiRequest(baseUrl, "api/v1/auth/me", { jar: second });
      requireStatus(oldProfile, [401, 403], "revoked second pre-MFA session");

      fresh = new CookieJar();
      let freshCsrf = await getCsrf(baseUrl, fresh);
      const passwordOnly = await apiRequest(baseUrl, "api/v1/auth/login", {
        jar: fresh,
        method: "POST",
        headers: { "X-CSRF-TOKEN": freshCsrf },
        json: { identifier: process.env.SECURITY_TEST_MFA_ADMIN_USERNAME, password: process.env.SECURITY_TEST_MFA_ADMIN_PASSWORD }
      });
      requireStatus(passwordOnly, [202], "password-only login after MFA enrollment");
      if (passwordOnly.body?.requiresTwoFactor !== true || fresh.header().includes("pb.session=")) throw new Error("Password-only login bypassed the MFA challenge.");

      const verified = await apiRequest(baseUrl, "api/v1/auth/login/2fa", {
        jar: fresh,
        method: "POST",
        headers: { "X-CSRF-TOKEN": freshCsrf },
        json: { code: totp(setup.body.sharedKey), recoveryCode: false }
      });
      requireStatus(verified, [200], "TOTP login");
      if (!(verified.body?.roles ?? []).includes("Admin") || !fresh.header().includes("pb.session=")) throw new Error("Valid MFA login did not issue the Admin session.");
      freshCsrf = await getCsrf(baseUrl, fresh);

      const adminAccess = await apiRequest(baseUrl, "api/v1/admin/comments?status=Pending&page=1", { jar: fresh });
      requireStatus(adminAccess, [200], "MFA-verified Admin endpoint access");
      if (pendingCaptchaCommentId) {
        const pendingRow = adminAccess.body?.items?.find((item) => item.id === pendingCaptchaCommentId);
        if (!pendingRow || pendingRow.status !== "Pending") throw new Error("Valid CAPTCHA comment was not pending in the MFA-protected moderation queue.");
        const moderation = await apiRequest(baseUrl, `api/v1/admin/comments/${pendingCaptchaCommentId}/moderate`, {
          jar: fresh,
          method: "POST",
          headers: { "X-CSRF-TOKEN": freshCsrf },
          json: { status: "Rejected", reason: "Disposable security regression test" }
        });
        requireStatus(moderation, [200], "MFA-protected moderation rejects pending comment");
        if (moderation.body?.status !== "Rejected") throw new Error("Moderation did not record Rejected status.");
        const publicAfterModeration = await apiRequest(baseUrl, `api/v1/public/content/${process.env.SECURITY_TEST_CONTENT_ID}/${process.env.SECURITY_TEST_LOCALE}/comments?page=1`);
        requireStatus(publicAfterModeration, [200], "public comments after rejection");
        if (publicAfterModeration.body?.items?.some((item) => item.id === pendingCaptchaCommentId)) throw new Error("Rejected comment appeared in the public comments response.");
      }

      await runContentWorkflow(baseUrl, fresh, freshCsrf);
      await runNewsletterConsent(baseUrl, fresh, freshCsrf);

      const secondSetup = await apiRequest(baseUrl, "api/v1/auth/2fa/setup", {
        jar: fresh,
        method: "POST",
        headers: { "X-CSRF-TOKEN": freshCsrf },
        json: { currentPassword: process.env.SECURITY_TEST_MFA_ADMIN_PASSWORD }
      });
      requireStatus(secondSetup, [409], "already-enabled MFA secret is not re-exposed");
      if (secondSetup.body?.sharedKey) throw new Error("Already-enabled account exposed its TOTP secret again.");
    } finally {
      for (const [jar, token] of [[first, firstCsrf], [second, secondCsrf], [fresh, undefined]]) {
        if (!jar.header().includes("pb.session=")) continue;
        try {
          const csrf = token ?? await getCsrf(baseUrl, jar);
          const loggedOut = await apiRequest(baseUrl, "api/v1/auth/logout", { jar, method: "POST", headers: { "X-CSRF-TOKEN": csrf }, json: {} });
          requireStatus(loggedOut, [204, 401], "MFA test session cleanup");
        } catch (error) {
          console.error(`Cleanup warning (disposable test environment only): ${error.message}`);
        }
      }
    }
  });

  console.log(`\nSummary: ${passes.length} passed, ${failures.length} failed, ${notRun.length} not run.`);
  if (failures.length) process.exitCode = 1;
}

await main();
