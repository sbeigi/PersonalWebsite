import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { apiRequest, CookieJar, requireStatus } from "./security-runner/safety.mjs";

/**
 * Run inside the disposable F1/API acceptance session after Admin MFA is enrolled.
 * Adapter: { base: loopback URL, jar: MFA Admin CookieJar, create(path, body),
 * write(path, options) }. `write` and `create` must use the active admin CSRF token.
 * Requires the FullStackSmoke published Article fixture in FULLSTACK_TEST_SLUG and
 * the verified disposable Reader fixture/password in FULLSTACK_TEST_USERNAME/PASSWORD.
 */
export async function runAnalyticsAcceptance({ base, jar, create }) {
  const slug = process.env.FULLSTACK_TEST_SLUG;
  const title = process.env.FULLSTACK_TEST_TITLE;
  if (!slug || !title) throw new Error("Published FullStackSmoke article fixture is required for analytics acceptance.");

  const date = new Date().toISOString().slice(0, 10);
  const read = (path, options = {}) => apiRequest(base, path, options);
  const visitorJar = new CookieJar();
  const visitorCsrf = await read("api/v1/auth/csrf", { jar: visitorJar });
  requireStatus(visitorCsrf, [200], "anonymous visitor CSRF setup");
  const recordView = (kind, locale, viewSlug) => read("api/v1/analytics/page-view", {
    jar: visitorJar,
    method: "POST",
    headers: { "X-CSRF-TOKEN": visitorCsrf.body.token },
    json: { kind, locale, slug: viewSlug },
  });
  const anonymous = await read("api/v1/admin/analytics/summary");
  requireStatus(anonymous, [401, 403], "anonymous analytics denial");
  requireStatus(await read("api/v1/admin/seo"), [401, 403], "anonymous SEO denial");

  const before = await read(`api/v1/admin/analytics/summary?from=${date}&to=${date}`, { jar });
  requireStatus(before, [200], "AdminMfa analytics summary");
  assert.equal(before.headers.get("cache-control"), "no-store", "analytics summary must not be cached");
  assert.equal(before.body.metric, "observed_page_view_events_not_unique_visitors");
  assert.ok(Array.isArray(before.body.items));
  const prior = before.body.items.find((item) => item.locale === "en" && item.slug === slug);
  const priorViews = prior?.observedPageViews ?? 0;

  const recorded = await recordView("Article", "en", slug);
  requireStatus(recorded, [204], "published locale page view");

  const after = await read(`api/v1/admin/analytics/summary?from=${date}&to=${date}`, { jar });
  requireStatus(after, [200], "summary after page view");
  assert.equal(after.headers.get("cache-control"), "no-store", "analytics summary must not be cached");
  const row = after.body.items.find((item) => item.locale === "en" && item.slug === slug);
  assert.ok(row, "published article must be represented by its localized variant");
  assert.equal(row.kind, "Article");
  assert.equal(row.title, title);
  assert.equal(row.observedPageViews, priorViews + 1, "one explicit event must add one recorded view");
  assert.ok(row.contentVariantId, "summary should identify the localized variant");

  requireStatus(await recordView("Article", "en", `missing-${randomUUID()}`), [404], "unavailable article cannot record a view");
  requireStatus(await recordView("Article", "fa", `missing-${randomUUID()}`), [404], "missing locale cannot record a view");
  requireStatus(await recordView("NotAContentKind", "en", slug), [400], "invalid content kind cannot record a view");
  requireStatus(await read(`api/v1/admin/analytics/summary?from=${date}&to=2020-01-01`, { jar }), [400], "invalid summary range");

  const seo = await read("api/v1/admin/seo", { jar });
  requireStatus(seo, [200], "AdminMfa SEO inventory");
  assert.equal(seo.headers.get("cache-control"), "no-store", "SEO inventory must not be cached");
  assert.ok(Array.isArray(seo.body.items));
  assert.ok(seo.body.items.some((item) => item.locale === "en" && item.slug === slug && item.title === title), "SEO inventory should include the published fixture");

  const draftSlug = `analytics-draft-${randomUUID()}`;
  const draft = await create("api/v1/content", {
    kind: "Article", locale: "en", slug: draftSlug, status: "Draft", title: "Disposable analytics draft", body: "Test only",
  });
  requireStatus(draft, [201], "create private analytics fixture");
  requireStatus(await recordView("Article", "en", draftSlug), [404], "draft cannot record a view");
  assert.ok(!seo.body.items.some((item) => item.locale === "en" && item.slug === draftSlug), "SEO inventory must omit draft content");

  const readerUsername = process.env.FULLSTACK_TEST_USERNAME;
  const readerPassword = process.env.FULLSTACK_TEST_PASSWORD;
  if (!readerUsername || !readerPassword) throw new Error("Verified disposable Reader credentials are required for analytics authorization checks.");
  const readerJar = new CookieJar();
  const csrf = await read("api/v1/auth/csrf", { jar: readerJar });
  requireStatus(csrf, [200], "Reader CSRF setup");
  const login = await read("api/v1/auth/login", {
    jar: readerJar,
    method: "POST",
    headers: { "X-CSRF-TOKEN": csrf.body.token },
    json: { identifier: readerUsername, password: readerPassword },
  });
  requireStatus(login, [200], "verified Reader login");
  requireStatus(await read("api/v1/admin/analytics/summary", { jar: readerJar }), [403], "Reader analytics denial");
  requireStatus(await read("api/v1/admin/seo", { jar: readerJar }), [403], "Reader SEO denial");
  const readerCsrf = await read("api/v1/auth/csrf", { jar: readerJar });
  requireStatus(await read("api/v1/auth/logout", { jar: readerJar, method: "POST", headers: { "X-CSRF-TOKEN": readerCsrf.body.token }, json: {} }), [204], "Reader session cleanup");

  const moderatorUsername = process.env.ANALYTICS_TEST_MODERATOR_USERNAME;
  const moderatorPassword = process.env.ANALYTICS_TEST_MODERATOR_PASSWORD;
  if (moderatorUsername && moderatorPassword) {
    const moderatorJar = new CookieJar();
    const moderatorCsrf = await read("api/v1/auth/csrf", { jar: moderatorJar });
    requireStatus(moderatorCsrf, [200], "Moderator CSRF setup");
    const moderatorLogin = await read("api/v1/auth/login", {
      jar: moderatorJar,
      method: "POST",
      headers: { "X-CSRF-TOKEN": moderatorCsrf.body.token },
      json: { identifier: moderatorUsername, password: moderatorPassword },
    });
    requireStatus(moderatorLogin, [200], "MFA-disabled Moderator login");
    assert.ok(moderatorLogin.body.roles?.includes("Moderator"));
    requireStatus(await read("api/v1/admin/analytics/summary", { jar: moderatorJar }), [403], "Moderator without AdminMfa analytics denial");
    requireStatus(await read("api/v1/admin/seo", { jar: moderatorJar }), [403], "Moderator without AdminMfa SEO denial");
    requireStatus(await read("api/v1/auth/logout", { jar: moderatorJar, method: "POST", headers: { "X-CSRF-TOKEN": moderatorCsrf.body.token }, json: {} }), [204], "Moderator session cleanup");
  } else {
    console.log("NOT RUN: Moderator denial requires ANALYTICS_TEST_MODERATOR_USERNAME and ANALYTICS_TEST_MODERATOR_PASSWORD.");
  }

  console.log("PASS: published-only page-view recording, localized summary projection, 90-day range validation, private no-store reports, draft exclusion, and Reader/AdminMfa authorization.");
}
