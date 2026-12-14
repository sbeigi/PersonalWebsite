import { test } from "node:test";
import assert from "node:assert/strict";
import { editorialWritePacer, isRateLimitedEditorialWrite } from "./editorial-write-pacer.mjs";

test("matches only endpoints wired to the editorial write limiter", () => {
  for (const [path, method] of [
    ["api/v1/content", "POST"],
    ["api/v1/content/123/en", "PUT"],
    ["api/v1/content/123/shared", "PUT"],
    ["api/v1/content/123/en/article", "PUT"],
    ["api/v1/content/123/en/structured", "PUT"],
    ["api/v1/content/123/en/revisions/456/restore", "POST"],
    ["api/v1/admin/taxonomy/categories", "POST"],
    ["api/v1/admin/taxonomy/tags/123", "PUT"],
    ["api/v1/admin/taxonomy/series/123", "DELETE"],
    ["api/v1/admin/media", "POST"],
  ]) assert.equal(isRateLimitedEditorialWrite(path, method), true, `${method} ${path}`);

  for (const [path, method] of [
    ["api/v1/content/123/en", "POST"],
    ["api/v1/content/123/en/publish", "POST"],
    ["api/v1/content/123/en/unpublish", "POST"],
    ["api/v1/admin/media/123/archive", "POST"],
    ["api/v1/admin/taxonomy/categories", "GET"],
  ]) assert.equal(isRateLimitedEditorialWrite(path, method), false, `${method} ${path}`);
});

test("paces completed writes before dispatching a coordinated batch", async () => {
  let time = 0;
  let calls = 0;
  const waits = [];
  const pace = editorialWritePacer({
    now: () => time,
    wait: async (duration) => { waits.push(duration); time += duration; },
  });
  const request = () => { calls++; return calls; };
  assert.deepEqual(await pace(Array(7).fill(request)), [1, 2, 3, 4, 5, 6, 7]);
  time = 100;
  assert.deepEqual(await pace([request]), [8]);
  time = 1000;
  assert.deepEqual(await pace([request, request]), [9, 10]);
  assert.deepEqual(waits, [59100]);
  assert.equal(calls, 10);
});
