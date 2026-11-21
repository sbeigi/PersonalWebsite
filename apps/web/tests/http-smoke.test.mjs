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

const smokeArticle = {
  id: "00000000-0000-4000-8000-000000000001",
  kind: "Article",
  locale: "fa",
  slug: "qa-smoke",
  title: "QA-only article",
  summary: "Test adapter content.",
  body: "A plain text paragraph.\n\n<script>alert(1)</script>",
  seo: { title: "QA-only article", description: "Test adapter content." },
  publishedAt: "2026-01-01T00:00:00Z",
  version: "00000000-0000-4000-8000-000000000002",
};

before(async () => {
  apiServer = createHttpServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost");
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
    if (url.pathname === "/api/v1/auth/notifications/preferences" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ replyNotificationsEnabled: true }));
      return;
    }
    if (url.pathname === "/api/v1/content" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ items: [] }));
      return;
    }
    if (url.pathname === "/api/v1/admin/media" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ items: [] }));
      return;
    }
    if (url.pathname === "/api/v1/admin/comments" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ page: 1, items: [] }));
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
    if (url.pathname.endsWith("/qa-smoke")) {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(smokeArticle));
      return;
    }
    if (/^\/api\/v1\/public\/(Page|Article|Project|Resource)\/(fa|en|tr)$/.test(url.pathname)) {
      const items = url.pathname === "/api/v1/public/Article/fa" ? [smokeArticle] : [];
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ items }));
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

test("public content adapter maps the exact-locale API article body", async () => {
  const response = await fetch(`${baseUrl}/fa/articles/qa-smoke`);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /QA-only article/);
  assert.match(html, /A plain text paragraph\./);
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
  assert.doesNotMatch(sitemapXml, /qa-smoke/);

  const robots = await fetch(`${baseUrl}/robots.txt`);
  assert.equal(robots.status, 200);
  assert.match(await robots.text(), /Sitemap: https:\/\/personalwebsite\.example\.test\/sitemap\.xml/);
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
