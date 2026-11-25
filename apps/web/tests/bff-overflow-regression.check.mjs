import { test } from "node:test";
import { strict as assert } from "node:assert";
import { readBoundedBody } from "../src/app/api/backend/[...path]/route.ts";

function headersWith(contentLength) {
  return {
    get: (name) => (name === "content-length" ? contentLength : null),
  };
}

function makeReader({ chunks, cancelRejects = false, readError }) {
  let index = 0;
  let done = false;
  let canceled = false;
  return {
    getReader: () => ({
      read: async () => {
        if (canceled) throw new Error("stream already canceled");
        if (readError) throw new Error(readError);
        if (done) return { done: true, value: null };
        if (index < chunks.length) {
          const value = chunks[index];
          index += 1;
          return { done: false, value };
        }
        done = true;
        return { done: true, value: null };
      },
      cancel: async () => {
        canceled = true;
        if (cancelRejects) throw new Error("cancel rejected");
        return undefined;
      },
      releaseLock: () => { /* no-op */ },
    }),
  };
}

function makeRequest({ chunks, cancelRejects = false, readError, contentLength }) {
  return {
    headers: headersWith(contentLength),
    body: makeReader({ chunks, cancelRejects, readError }),
  };
}

test("readBoundedBody returns null on overflow even when reader.cancel() succeeds", async () => {
  const limit = 100;
  const chunks = [Buffer.alloc(60), Buffer.alloc(60)];
  const request = makeRequest({ chunks });
  const result = await readBoundedBody(request, limit);
  assert.equal(result, null);
});

test("readBoundedBody returns null on overflow even when reader.cancel() rejects", async () => {
  const limit = 100;
  const chunks = [Buffer.alloc(60), Buffer.alloc(60)];
  const request = makeRequest({ chunks, cancelRejects: true });
  const result = await readBoundedBody(request, limit);
  assert.equal(result, null);
});

test("readBoundedBody returns body when under limit", async () => {
  const limit = 200;
  const chunks = [Buffer.from("hello"), Buffer.from(" world")];
  const request = makeRequest({ chunks });
  const result = await readBoundedBody(request, limit);
  assert.ok(result !== null);
  assert.equal(result.toString(), "hello world");
});

test("readBoundedBody returns null immediately when declared length exceeds limit", async () => {
  const limit = 100;
  const request = makeRequest({ chunks: [], contentLength: "200" });
  const result = await readBoundedBody(request, limit);
  assert.equal(result, null);
});

test("readBoundedBody returns empty buffer when no body", async () => {
  const request = { headers: headersWith(null), body: null };
  const result = await readBoundedBody(request, 1000);
  assert.ok(Buffer.isBuffer(result));
  assert.equal(result.length, 0);
});
