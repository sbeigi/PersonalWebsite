import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const source = async (path) => readFile(path, "utf8");

test("public view tracker uses same-origin CSRF, no-store requests, and route-key dedupe", async () => {
  const tracker = await source("src/components/page-view-tracker.tsx");
  assert.match(tracker, /fetch\("\/api\/backend\/auth\/csrf", \{ cache: "no-store", credentials: "same-origin" \}\)/);
  assert.match(tracker, /"x-csrf-token": token/);
  assert.match(tracker, /credentials: "same-origin"/);
  assert.match(tracker, /cache: "no-store"/);
  assert.match(tracker, /lastSentKey\.current === routeKey/);
  assert.match(tracker, /type PublicKind = "Page" \| "Article" \| "Project" \| "Resource"/);
});

test("tracker is attached only to CMS-backed published detail and page templates", async () => {
  const [article, entries, home, service] = await Promise.all([
    source("src/components/article-detail-template.tsx"),
    source("src/components/public-content-templates.tsx"),
    source("src/app/[locale]/page.tsx"),
    source("src/components/service-page-template.tsx"),
  ]);
  assert.match(article, /PageViewTracker kind="Article" locale=\{locale\} slug=\{article\.slug\}/);
  assert.match(entries, /const pageViewKind = kind === "projects" \? "Project" : "Resource"/);
  assert.match(entries, /PageViewTracker kind=\{pageViewKind\} locale=\{locale\} slug=\{entry\.slug\}/);
  assert.match(entries, /content && <PageViewTracker kind="Page" locale=\{locale\} slug="about"/);
  assert.match(home, /content\.hero && <PageViewTracker kind="Page" locale=\{locale\} slug="home"/);
  assert.match(service, /kind === "contact" && content && <PageViewTracker kind="Page" locale=\{locale\} slug="contact"/);
});
