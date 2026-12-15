import { after, before, test } from "node:test";
import { strict as assert } from "node:assert";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createServer as createHttpServer } from "node:http";
import { request as httpRequest } from "node:http";
import { setTimeout as delay } from "node:timers/promises";

let child;
let baseUrl;
let apiServer;
let apiUrl;
let mediaUploadCalls = 0;
let sitemapApiUnavailable = false;
let homeFixturePublished = false;
let paginationFixture = false;
const resourceVariantId = "00000000-0000-4000-8000-000000000020";
const resourceMediaId = "00000000-0000-4000-8000-000000000021";
const mediaCatalog = Array.from({ length: 205 }, (_, index) => ({
  id: `00000000-0000-4000-8000-${(index + 100).toString(16).padStart(12, "0")}`,
  title: `Cover image ${index + 1}`,
  visibility: "Public",
  archivedAt: null,
  contentType: "image/webp",
  resourceContentVariantId: null,
}));

const smokeArticle = {
  id: "00000000-0000-4000-8000-000000000001",
  kind: "Article",
  locale: "fa",
  slug: "qa-smoke",
  title: "QA-only article",
  summary: "Test adapter content.",
  body: "A plain text paragraph.\n\n<script>alert(1)</script>\n\n## Fixture heading\n\n- first item\n- second item\n\n> Fixture quotation\n\n| Name | Value |\n| --- | --- |\n| Alpha | Beta |\n\n```csharp\npublic List<Foo> items;\n```",
  seo: { title: "Fixture SEO title", description: "Fixture SEO description." },
  publishedAt: "2026-01-01T00:00:00Z",
  version: "00000000-0000-4000-8000-000000000002",
};
const editorialFixtures = [
  { ...smokeArticle, status: "Published" },
  { ...smokeArticle, slug: "draft", status: "Draft" },
  { ...smokeArticle, slug: "unpublished-translation", locale: "en", status: "Review" },
  { ...smokeArticle, slug: "unsupported", kind: "Other", status: "Published" },
];

before(async () => {
  apiServer = createHttpServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (sitemapApiUnavailable && url.pathname.startsWith("/api/v1/public/")) {
      response.writeHead(503).end();
      return;
    }
    if (url.pathname === `/api/v1/public/resources/${resourceVariantId}/downloads/${resourceMediaId}`) {
      response.writeHead(206, { "content-type": "application/pdf", "content-range": "bytes 0-3/10", "accept-ranges": "bytes", "x-content-type-options": "nosniff" }).end("test");
      return;
    }
    if (url.pathname === "/api/v1/admin/media" && request.method === "POST") {
      mediaUploadCalls += 1;
      let bodyBytes = 0;
      request.on("data", (chunk) => { bodyBytes += chunk.length; });
      request.on("end", () => response.writeHead(201, { "content-type": "application/json" }).end(JSON.stringify({ bodyBytes })));
      return;
    }
    if (url.pathname === "/api/v1/auth/csrf" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json", "set-cookie": "pb.csrf=csrf-test; Path=/; HttpOnly; SameSite=Lax" }).end(JSON.stringify({ token: "csrf-test" }));
      return;
    }
    if (url.pathname === "/api/v1/auth/me" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ id: "00000000-0000-4000-8000-000000000010", userName: "reader", displayName: "Reader", emailVerified: true, roles: ["Admin", "Moderator"] }));
      return;
    }
    if (url.pathname === "/api/v1/auth/sessions" && request.method === "GET") {
      response.writeHead(302, { location: "https://attacker.example.test/collect", "set-cookie": "session=should-not-forward" }).end();
      return;
    }
    if (url.pathname === "/api/v1/auth/sessions/00000000-0000-4000-8000-000000000012" && request.method === "DELETE") {
      response.writeHead(204).end();
      return;
    }
    if (url.pathname === "/api/v1/auth/notifications/preferences" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ replyNotificationsEnabled: true }));
      return;
    }
    if (url.pathname === "/api/v1/analytics/page-view" && request.method === "POST") {
      response.writeHead(204).end();
      return;
    }
    if (url.pathname === "/api/v1/admin/analytics/summary" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify({ metric: "observed_page_view_events_not_unique_visitors", items: [] }));
      return;
    }
    if (url.pathname === "/api/v1/admin/seo" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify({ items: [] }));
      return;
    }
    if (url.pathname === "/api/v1/admin/contact/retention-preview" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify({ enabled: false, retentionDays: 180, eligibleSoftDeletedCount: 0, cutoffUtc: "2026-01-01T00:00:00Z" }));
      return;
    }
    if (url.pathname === "/api/v1/content" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ items: [], page: 1, hasMore: false }));
      return;
    }
    if (/^\/api\/v1\/(admin\/taxonomy\/(categories|tags|series)|content\/[0-9a-f-]{36}\/(shared|en\/(article|structured|revisions\/[0-9a-f-]{36}\/restore))|admin\/resources\/[0-9a-f-]{36}\/versions)/.test(url.pathname)) {
      const result = { method: request.method, match: request.headers["if-match"], shared: request.headers["if-match-shared"] };
      const taxonomyCreate = request.method === "POST" && url.pathname === "/api/v1/admin/taxonomy/categories";
      const location = taxonomyCreate ? { location: `${url.pathname}/00000000-0000-4000-8000-000000000011` } : {};
      response.writeHead(taxonomyCreate ? 201 : 200, { "content-type": "application/json", ...location }).end(JSON.stringify(result));
      return;
    }
    if (url.pathname === "/api/v1/admin/media" && request.method === "GET") {
      const publicImages = url.searchParams.get("publicImages") === "true";
      const page = Number(url.searchParams.get("page") ?? 1);
      const pageSize = Number(url.searchParams.get("pageSize") ?? 200);
      const items = publicImages ? mediaCatalog : [];
      const start = (page - 1) * pageSize;
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({
        items: items.slice(start, start + pageSize), page, pageSize, hasMore: start + pageSize < items.length,
      }));
      return;
    }
    if (url.pathname === "/api/v1/admin/comments" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ page: 1, items: [] }));
      return;
    }
    if (url.pathname === "/api/v1/admin/comments/moderate-bulk" && request.method === "POST") {
      let body = "";
      request.on("data", (chunk) => { body += chunk; });
      request.on("end", () => response.writeHead(200, { "content-type": "application/json" }).end(body));
      return;
    }
    if (/^\/api\/v1\/public\/content\/[0-9a-f-]+\/(fa|en|tr)\/comments$/.test(url.pathname) && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ page: 1, pageSize: 25, items: [] }));
      return;
    }
    if (url.pathname === "/api/v1/auth/register" && request.method === "POST") {
      if (!request.headers.cookie?.includes("pb.csrf=csrf-test") || request.headers["x-csrf-token"] !== "csrf-test" || request.headers.origin !== "http://localhost:3000") {
        response.writeHead(400, { "content-type": "application/json" }).end(JSON.stringify({ error: "csrf_validation_failed" }));
      } else {
        response.writeHead(202, { "content-type": "application/json" }).end(JSON.stringify({ delivery: "not-configured" }));
      }
      return;
    }
    if (url.pathname.endsWith("/service-fail")) {
      response.writeHead(503, { "content-type": "application/problem+json" }).end("{}");
      return;
    }
    if (homeFixturePublished && url.pathname === "/api/v1/public/Page/fa/home") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({
        ...smokeArticle, kind: "Page", slug: "home", title: "Published home fixture",
        heroPrimaryActionLabel: "Read fixture", heroPrimaryActionHref: "/fa/articles",
      }));
      return;
    }
    if (homeFixturePublished && url.pathname === "/api/v1/public/Page/fa/about") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({
        ...smokeArticle, kind: "Page", slug: "about", title: "Profile fixture", imageAltText: "Portrait fixture alt",
        structured: { about: { career: [], skillGroups: [], credentials: [], links: [
          { id: "1", label: "LinkedIn", url: "https://www.linkedin.com/in/qa-fixture/?trk=fixture" },
          { id: "2", label: "LinkedIn", url: "https://linkedin.com/in/qa-fixture" },
          { id: "3", label: "GitHub", url: "https://github.com/qa-fixture" },
          { id: "4", label: "Repository", url: "https://github.com/qa-fixture/project" },
          { id: "5", label: "External link", url: "https://profiles.example.test/in/qa-fixture" },
        ] } },
      }));
      return;
    }
    if (url.pathname === "/api/v1/public/Article/fa/qa-smoke" || url.pathname === "/api/v1/public/Article/fa/wrong-slug") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(smokeArticle));
      return;
    }
    if (/^\/api\/v1\/public\/(Page|Article|Project|Resource)\/(fa|en|tr)$/.test(url.pathname)) {
      const [, , , , kind, locale] = url.pathname.split("/");
      const items = editorialFixtures.filter((item) =>
        item.kind === kind && item.locale === locale && item.status === "Published",
      );
      if (paginationFixture && kind === "Article" && locale === "fa") {
        for (let index = 1; index <= 100; index++) items.push({
          ...smokeArticle, id: `pagination-${index}`, slug: `pagination-${index}`, title: `Pagination fixture ${index}`, isFeatured: true,
        });
        items[0] = { ...items[0], isFeatured: true };
      }
      const page = Number(url.searchParams.get("page") ?? 1);
      const pageSize = Number(url.searchParams.get("pageSize") ?? 50);
      const end = page * pageSize;
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({
        items: items.slice(end - pageSize, end), page, hasMore: end < items.length,
      }));
      return;
    }
    if (url.pathname.includes("/api/v1/public/")) {
      response.writeHead(404, { "content-type": "application/problem+json" }).end("{}");
      return;
    }
    response.writeHead(404).end();
  });
  await new Promise((resolve) => apiServer.listen(0, "127.0.0.1", resolve));
  apiUrl = `http://127.0.0.1:${apiServer.address().port}`;
  process.env.API_BASE_URL = apiUrl;
  process.env.PUBLIC_SITE_URL = "https://personalwebsite.example.test";

  const portServer = createServer();
  await new Promise((resolve, reject) => {
    portServer.once("error", reject);
    portServer.listen(0, "127.0.0.1", resolve);
  });
  const { port } = portServer.address();
  await new Promise((resolve, reject) => portServer.close((error) => error ? reject(error) : resolve()));
  baseUrl = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    stdio: "ignore",
    windowsHide: true,
  });

  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`next start exited with code ${child.exitCode}`);
    try {
      const response = await fetch(`${baseUrl}/fa`, { redirect: "manual" });
      if (response.status === 200) return;
    } catch {
      // The production server is still starting.
    }
    await delay(250);
  }
  throw new Error("Timed out waiting for the production Next.js server");
});

after(() => {
  if (child && child.exitCode === null) child.kill();
  if (apiServer) apiServer.close();
});

test("production HTTP serves correct locale document metadata and cookie theme", async () => {
  for (const [locale, direction] of [["fa", "rtl"], ["en", "ltr"], ["tr", "ltr"]]) {
    const response = await fetch(`${baseUrl}/${locale}`);
    assert.equal(response.status, 200, `${locale} status`);
    const html = await response.text();
    assert.match(html, new RegExp(`<html[^>]*lang="${locale}"[^>]*dir="${direction}"`));
    assert.match(html, /data-theme="light"/);
    assert.match(html, /hero-glass-1536\.webp/);
    assert.match(html, /siavash-original-960\.webp/);
    assert.match(html, /home-empty-state/);
    assert.equal((html.match(/class="home-empty-state"/g) ?? []).length, 3);
    assert.doesNotMatch(html, /home-feature-card/);
    assert.match(html, new RegExp(`href="/${locale}/projects`));
    assert.match(html, new RegExp(`href="/${locale}/resources`));
  }

  const darkResponse = await fetch(`${baseUrl}/en`, { headers: { cookie: "site-theme=dark" } });
  assert.equal(darkResponse.status, 200);
  assert.match(await darkResponse.text(), /<html[^>]*data-theme="dark"/);

  for (const asset of ["hero-glass-768.webp", "hero-glass-1536.webp", "siavash-original-640.webp", "siavash-original-960.webp"]) {
    const response = await fetch(`${baseUrl}/assets/${asset}`);
    assert.equal(response.status, 200, asset);
    assert.match(response.headers.get("content-type") ?? "", /image\/webp/);
  }
});

test("production HTTP returns 404 for an unsupported locale", async () => {
  const response = await fetch(`${baseUrl}/xx`);
  assert.equal(response.status, 404);
});

test("article list is locale-scoped, includes only published locale rows, and remains noindex", async () => {
  for (const [locale, title] of [["fa", null], ["en", "Articles"], ["tr", "Makaleler"]]) {
    const response = await fetch(`${baseUrl}/${locale}/articles`);
    assert.equal(response.status, 200, `${locale} article list status`);
    const html = await response.text();
    assert.match(html, /<meta[^>]+name="robots"[^>]+noindex/);
    if (locale === "fa") {
      assert.match(html, /QA-only article/);
      assert.match(html, /href="\/fa\/articles\/qa-smoke"/);
    } else {
      assert.match(html, /articles-empty/);
      assert.doesNotMatch(html, /QA-only article/);
    }
    if (title) assert.match(html, new RegExp(title));
    else assert.match(html, /<h1>[^<]+<\/h1>/);
    if (locale !== "fa") assert.doesNotMatch(html, /article-list-item/);
    assert.doesNotMatch(html, /href="\/[^"]+\/articles\/(?:module|sample|draft)/);
  }
});

test("article detail hides missing and unpublished slugs with a localized noindex state", async () => {
  const response = await fetch(`${baseUrl}/fa/articles/unpublished-entry`, { headers: { "user-agent": "Googlebot" } });
  assert.equal(response.status, 404);
  const html = await response.text();
  assert.match(html, /localized-not-found/);
  assert.match(html, /<meta[^>]+name="robots"[^>]+noindex/);
});

test("a mismatched API slug never renders at another content URL", async () => {
  const response = await fetch(`${baseUrl}/fa/articles/wrong-slug`, { headers: { "user-agent": "Googlebot" } });
  assert.equal(response.status, 404);
  assert.doesNotMatch(await response.text(), /QA-only article/);
});

test("public content adapter maps the exact-locale API article body", async () => {
  const response = await fetch(`${baseUrl}/fa/articles/qa-smoke`);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /QA-only article/);
  assert.match(html, /Fixture SEO title/);
  assert.match(html, /Fixture SEO description/);
  assert.match(html, /A plain text paragraph\./);
  assert.match(html, /id="section-1"/);
  assert.match(html, /List&lt;Foo&gt; items;/);
  assert.match(html, /code-token-keyword/);
  assert.match(html, /<li>first item<\/li>/);
  assert.match(html, /<blockquote>/);
  assert.match(html, /<table>/);
  assert.match(html, /<td>Alpha<\/td>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /noindex/);
  assert.match(html, /rel="canonical" href="https:\/\/personalwebsite\.example\.test\/fa\/articles\/qa-smoke"/);
  assert.match(html, /property="og:image"/);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
});

test("public content service errors are 503 and never cached", async () => {
  const response = await fetch(`${baseUrl}/fa/articles/service-fail`);
  assert.equal(response.status, 503);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  const html = await response.text();
  assert.match(html, /role="alert"/);
  assert.match(html, /سرویس محتوا موقتاً در دسترس نیست/);
});

test("public content routes keep localized noindex empty states without sample content", async () => {
  for (const [path, label] of [
    ["/en/about", "About"],
    ["/en/projects", "Projects"],
    ["/tr/resources", "Kaynaklar"],
    ["/en/contact", "Contact"],
    ["/en/newsletter", "Newsletter"],
  ]) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.match(html, /<meta[^>]+name="robots"[^>]+noindex/);
    assert.match(html, new RegExp(label));
    assert.doesNotMatch(html, /sample content|lorem ipsum|fake project/i);
  }
});

test("RSS, sitemap, and robots publish safe noindex-aware metadata", async () => {
  const feed = await fetch(`${baseUrl}/feed.xml`);
  assert.equal(feed.status, 200);
  assert.match(feed.headers.get("content-type") ?? "", /application\/rss\+xml/);
  const rss = await feed.text();
  assert.match(rss, /<rss version="2.0"/);
  assert.match(rss, /<title>QA-only article<\/title>/);
  assert.match(rss, /https:\/\/personalwebsite\.example\.test\/fa\/articles\/qa-smoke/);

  const sitemap = await fetch(`${baseUrl}/sitemap.xml`);
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("x-robots-tag") ?? "", /noindex/);
  const sitemapXml = await sitemap.text();
  assert.match(sitemapXml, /<urlset/);
  assert.match(sitemapXml, /https:\/\/personalwebsite\.example\.test\/fa\/articles\/qa-smoke/);
  assert.doesNotMatch(sitemapXml, /\/(?:en|tr)\/articles\/qa-smoke/);
  assert.doesNotMatch(sitemapXml, /draft|unpublished-translation|unsupported/);
  assert.equal((await fetch(`${baseUrl}/fa/articles/qa-smoke`)).status, 200);

  const robots = await fetch(`${baseUrl}/robots.txt`);
  assert.equal(robots.status, 200);
  assert.match(await robots.text(), /Sitemap: https:\/\/personalwebsite\.example\.test\/sitemap\.xml/);
});

test("sitemap returns an uncached 503 when the content API is unavailable", async () => {
  sitemapApiUnavailable = true;
  try {
    const response = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(response.status, 503);
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    assert.match(response.headers.get("x-robots-tag") ?? "", /noindex/);
  } finally {
    sitemapApiUnavailable = false;
  }
});

test("home keeps its localized unavailable state and safe metadata when the content API is unavailable", async () => {
  sitemapApiUnavailable = true;
  try {
    for (const [locale, direction, title, unavailable] of [
      ["fa", "rtl", "خانه", "خدمت محتوای در دسترس نیست"],
      ["en", "ltr", "Home", "The content service is unavailable. Please try again later."],
      ["tr", "ltr", "Ana sayfa", "İçerik hizmeti kullanılamıyor. Lütfen daha sonra tekrar deneyin."],
    ]) {
      const response = await fetch(`${baseUrl}/${locale}`);
      assert.equal(response.status, 200, locale);
      const html = await response.text();
      assert.match(html, new RegExp(`<html[^>]+lang="${locale}"[^>]+dir="${direction}"`), locale);
      assert.match(html, new RegExp(`<title>${title}</title>`), locale);
      assert.match(html, /name="robots"[^>]+noindex/, locale);
      assert.match(html, new RegExp(unavailable.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&")), locale);
      assert.match(html, /<main[^>]+id="main"/, locale);
      assert.match(html, new RegExp(`rel="canonical" href="https:\\/\\/personalwebsite\\.example\\.test\\/${locale}"`), locale);
      assert.doesNotMatch(html, /This page couldn.t load/, locale);
    }
  } finally {
    sitemapApiUnavailable = false;
  }
});

test("home reflects published fixture and removal without rebuilding", async () => {
  homeFixturePublished = true;
  try {
    const html = await (await fetch(`${baseUrl}/fa`)).text();
    assert.match(html, /Published home fixture/);
    assert.match(html, /Read fixture/);
    assert.match(html, /Portrait fixture alt/);
    const sitemap = await (await fetch(`${baseUrl}/sitemap.xml`)).text();
    assert.match(sitemap, /https:\/\/personalwebsite\.example\.test\/fa\/about/);
  } finally {
    homeFixturePublished = false;
  }
  const html = await (await fetch(`${baseUrl}/fa`)).text();
  assert.doesNotMatch(html, /Published home fixture|Read fixture|Portrait fixture alt/);
});

test("published About emits sameAs only for professional profile links in that locale", async () => {
  homeFixturePublished = true;
  try {
    const response = await fetch(`${baseUrl}/fa/about`);
    assert.equal(response.status, 200);
    const html = await response.text();
    const scripts = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)];
    const profile = scripts.map(([, json]) => JSON.parse(json)).find((data) => data["@type"] === "ProfilePage");
    assert.equal(profile?.url, "https://personalwebsite.example.test/fa/about");
    assert.deepEqual(profile.mainEntity.sameAs, ["https://www.linkedin.com/in/qa-fixture", "https://github.com/qa-fixture"]);
    const untranslated = await fetch(`${baseUrl}/en/about`);
    assert.doesNotMatch(await untranslated.text(), /"@type":"ProfilePage"/);
  } finally {
    homeFixturePublished = false;
  }
  const unpublished = await fetch(`${baseUrl}/fa/about`);
  assert.doesNotMatch(await unpublished.text(), /"@type":"ProfilePage"/);
});

test("sitemap and RSS return 503 when PUBLIC_SITE_URL is missing or not HTTP(S)", async () => {
  for (const origin of ["", "not-a-url", "ftp://personalwebsite.example.test"]) {
    const portServer = createServer();
    await new Promise((resolve) => portServer.listen(0, "127.0.0.1", resolve));
    const { port } = portServer.address();
    await new Promise((resolve) => portServer.close(resolve));
    const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
      env: { ...process.env, PUBLIC_SITE_URL: origin },
      stdio: "ignore",
      windowsHide: true,
    });
    try {
      const deadline = Date.now() + 20_000;
      let response;
      while (Date.now() < deadline) {
        if (server.exitCode !== null) throw new Error(`next start exited with code ${server.exitCode}`);
        try {
          response = await fetch(`http://127.0.0.1:${port}/sitemap.xml`);
          break;
        } catch {
          await delay(250);
        }
      }
      assert.ok(response, "Next.js server did not start");
      assert.equal(response.status, 503);
      assert.match(response.headers.get("cache-control") ?? "", /no-store/);
      assert.match(response.headers.get("x-robots-tag") ?? "", /noindex/);
      const feedResponse = await fetch(`http://127.0.0.1:${port}/feed.xml`);
      assert.equal(feedResponse.status, 503);
      assert.match(feedResponse.headers.get("cache-control") ?? "", /no-store/);
    } finally {
      server.kill();
    }
  }
});

test("same-origin auth BFF forwards CSRF cookie and request token", async () => {
  const csrf = await fetch(`${baseUrl}/api/backend/auth/csrf`);
  assert.equal(csrf.status, 200);
  const csrfBody = await csrf.json();
  assert.equal(csrfBody.token, "csrf-test");
  const cookie = csrf.headers.getSetCookie().join("; ");
  assert.match(cookie, /pb\.csrf=csrf-test/);
  assert.match(cookie, /HttpOnly/);

  const registration = await fetch(`${baseUrl}/api/backend/auth/register`, {
    method: "POST",
    headers: { cookie, origin: "http://localhost:3000", "x-csrf-token": csrfBody.token, "content-type": "application/json" },
    body: JSON.stringify({ username: "reader", email: "reader@example.test", password: "Test-only-password", displayName: "Reader" }),
  });
  assert.equal(registration.status, 202);
  assert.equal((await registration.json()).delivery, "not-configured");

  const rejected = await fetch(`${baseUrl}/api/backend/auth/register`, {
    method: "POST",
    headers: { cookie, origin: "http://localhost:3000", "content-type": "application/json" },
    body: JSON.stringify({ username: "reader", email: "reader@example.test", password: "Test-only-password", displayName: "Reader" }),
  });
  assert.equal(rejected.status, 400);

  const untrustedOrigin = await fetch(`${baseUrl}/api/backend/auth/register`, {
    method: "POST",
    headers: { cookie, origin: "https://attacker.example.test", "x-csrf-token": csrfBody.token, "content-type": "application/json" },
    body: JSON.stringify({ username: "reader", email: "reader@example.test", password: "Test-only-password", displayName: "Reader" }),
  });
  assert.equal(untrustedOrigin.status, 400);

  const disallowedPath = await fetch(`${baseUrl}/api/backend/external/https%3A%2F%2Fattacker.example.test`);
  assert.equal(disallowedPath.status, 404);
  const externalRedirect = await fetch(`${baseUrl}/api/backend/auth/sessions`, { redirect: "manual" });
  assert.equal(externalRedirect.status, 502);
  assert.equal(externalRedirect.headers.get("location"), null);
  assert.equal(externalRedirect.headers.get("set-cookie"), null);
});

test("BFF forwards bulk moderation while restricting methods", async () => {
  const payload = { commentIds: ["00000000-0000-4000-8000-000000000011"], status: "Approved", reason: null };
  const response = await fetch(`${baseUrl}/api/backend/admin/comments/moderate-bulk`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), payload);
  assert.equal((await fetch(`${baseUrl}/api/backend/admin/comments/moderate-bulk`)).status, 404);
});

test("BFF permits session revocation without exposing unrelated routes", async () => {
  const path = "/api/backend/auth/sessions/00000000-0000-4000-8000-000000000012";
  assert.equal((await fetch(`${baseUrl}${path}`, { method: "DELETE" })).status, 204);
  assert.equal((await fetch(`${baseUrl}${path}`, { method: "POST" })).status, 404);
});

test("BFF allows only the analytics write and private Admin analytics reads", async () => {
  const view = await fetch(`${baseUrl}/api/backend/analytics/page-view`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind: "Article", locale: "en", slug: "published-test" }),
  });
  assert.equal(view.status, 204);
  assert.equal((await fetch(`${baseUrl}/api/backend/analytics/page-view`)).status, 404);

  const summary = await fetch(`${baseUrl}/api/backend/admin/analytics/summary?from=2026-01-01&to=2026-01-31`);
  assert.equal(summary.status, 200);
  assert.equal((await summary.json()).metric, "observed_page_view_events_not_unique_visitors");
  assert.equal((await fetch(`${baseUrl}/api/backend/admin/analytics/summary`, { method: "POST" })).status, 404);
  assert.equal((await fetch(`${baseUrl}/api/backend/admin/seo`)).status, 200);
  assert.equal((await fetch(`${baseUrl}/api/backend/admin/seo`, { method: "DELETE" })).status, 404);
});

test("BFF exposes only the private contact retention preview read", async () => {
  const response = await fetch(`${baseUrl}/api/backend/admin/contact/retention-preview`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { enabled: false, retentionDays: 180, eligibleSoftDeletedCount: 0, cutoffUtc: "2026-01-01T00:00:00Z" });
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await fetch(`${baseUrl}/api/backend/admin/contact/retention-preview`, { method: "DELETE" })).status, 404);
});

test("resource download forwards range and security headers", async () => {
  const response = await fetch(`${baseUrl}/api/backend/public/resources/${resourceVariantId}/downloads/${resourceMediaId}`, { headers: { range: "bytes=0-3" } });
  assert.equal(response.status, 206);
  assert.equal(response.headers.get("content-range"), "bytes 0-3/10");
  assert.equal(response.headers.get("accept-ranges"), "bytes");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(await response.text(), "test");
});

test("BFF caps chunked upload bodies before upstream and permits bounded multipart", async () => {
  const csrfResponse = await fetch(`${baseUrl}/api/backend/auth/csrf`);
  const { token } = await csrfResponse.json();
  const cookie = csrfResponse.headers.getSetCookie().join("; ");
  const before = mediaUploadCalls;

  const form = new FormData();
  form.append("file", new Blob([Buffer.from("small-upload")], { type: "image/png" }), "small.png");
  form.append("title", "Small test upload");
  form.append("altText", "Test image");
  form.append("license", "test only");
  form.append("visibility", "Draft");
  const accepted = await fetch(`${baseUrl}/api/backend/admin/media`, {
    method: "POST",
    headers: { cookie, origin: "http://localhost:3000", "x-csrf-token": token },
    body: form,
  });
  assert.equal(accepted.status, 201);
  assert.ok((await accepted.json()).bodyBytes > 0);
  assert.equal(mediaUploadCalls, before + 1);

  const url = new URL(`${baseUrl}/api/backend/admin/media`);
  const overflow = await new Promise((resolve, reject) => {
    const request = httpRequest({
      hostname: url.hostname,
      port: Number(url.port),
      path: url.pathname,
      method: "POST",
      headers: {
        "content-type": "multipart/form-data; boundary=chunked-test",
        "transfer-encoding": "chunked",
        cookie,
        origin: "http://localhost:3000",
        "x-csrf-token": token,
      },
    }, (response) => {
      response.resume();
      response.on("end", () => resolve(response));
    });
    request.on("error", reject);
    const chunk = Buffer.alloc(6 * 1024 * 1024, 65);
    for (let index = 0; index < 5; index += 1) request.write(chunk);
    request.end();
  });
  assert.equal(overflow.statusCode, 413);
  assert.equal(mediaUploadCalls, before + 1, "oversized request must not reach the API");
});


test("CMS BFF forwards approved methods and concurrency headers, and denies adjacent routes", async () => {
  const id = "00000000-0000-4000-8000-000000000011";
  const revision = "00000000-0000-4000-8000-000000000012";
  const requests = [
    ["admin/taxonomy/categories", "POST", 201],
    [`admin/taxonomy/tags/${id}`, "PUT", 200],
    [`admin/taxonomy/series/${id}`, "DELETE", 200],
    [`content/${id}/shared`, "PUT", 200],
    [`content/${id}/en/article`, "GET", 200],
    [`content/${id}/en/structured`, "PUT", 200],
    [`content/${id}/en/revisions/${revision}/restore`, "POST", 200],
    [`admin/resources/${id}/versions`, "GET", 200],
    ["admin/taxonomy/other", "POST", 404],
    [`admin/taxonomy/categories/${id}`, "POST", 404],
    [`content/${id}/shared`, "GET", 404],
    [`content/${id}/en/structured/extra`, "PUT", 404],
    [`content/${id}/xx/article`, "PUT", 404],
    [`content/${id}/en/revisions/${revision}/restore`, "GET", 404],
  ];
  for (const [path, method, status] of requests) {
    const response = await fetch(`${baseUrl}/api/backend/${path}`, {
      method, redirect: "manual", headers: { "if-match": `"${id}"`, "if-match-shared": `"${revision}"` },
    });
    assert.equal(response.status, status, `${method} ${path}`);
    if (status < 400) {
      assert.deepEqual(await response.json(), { method, match: `"${id}"`, shared: `"${revision}"` });
      assert.match(response.headers.get("cache-control"), /no-store/);
    }
    if (status === 201) assert.equal(response.headers.get("location"), `/api/backend/admin/taxonomy/categories/${id}`);
  }
});

test("cover-picker media query returns public-image pages through the BFF", async () => {
  for (const [page, firstTitle, hasMore] of [
    [1, "Cover image 1", true],
    [2, "Cover image 101", true],
    [3, "Cover image 201", false],
  ]) {
    const response = await fetch(`${baseUrl}/api/backend/admin/media?page=${page}&pageSize=100&publicImages=true`);
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.page, page);
    assert.equal(result.pageSize, 100);
    assert.equal(result.hasMore, hasMore);
    assert.equal(result.items[0].title, firstTitle);
    assert.ok(result.items.every(item => item.visibility === "Public" && item.contentType.startsWith("image/")
      && item.archivedAt === null && item.resourceContentVariantId === null));
  }
});


test("published lists, featured content, sitemap and RSS consume pages after the first 100 entries", async () => {
  paginationFixture = true;
  try {
    for (const [url, marker] of [
      ["/fa/articles", "Pagination fixture 100"],
      ["/fa", "Pagination fixture 100"],
      ["/sitemap.xml", "/fa/articles/pagination-100"],
      ["/feed.xml", "/fa/articles/pagination-100"],
    ]) {
      const response = await fetch(`${baseUrl}${url}`);
      assert.equal(response.status, 200);
      assert.ok((await response.text()).includes(marker), `Missing last page in ${url}`);
    }
  } finally { paginationFixture = false; }
});
