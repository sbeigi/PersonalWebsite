import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { strict as assert } from "node:assert";

const dashboardUrl = new URL("../src/components/admin-analytics-dashboard.tsx", import.meta.url);

test("analytics dashboard uses the matching empty state for views and SEO", async () => {
  const source = await readFile(dashboardUrl, "utf8");
  const viewsStart = source.indexOf("<h3>{text.viewsTitle}</h3>");
  const seoStart = source.indexOf("<h3>{text.seoTitle}</h3>");
  assert.notEqual(viewsStart, -1);
  assert.ok(seoStart > viewsStart);
  const viewsSection = source.slice(viewsStart, seoStart);
  const seoSection = source.slice(seoStart);
  assert.match(viewsSection, /<p>\{text\.emptyViews\}<\/p>/);
  assert.doesNotMatch(viewsSection, /text\.emptySeo/);
  assert.match(seoSection, /<p>\{text\.emptySeo\}<\/p>/);
  assert.doesNotMatch(seoSection, /text\.emptyViews/);
});
