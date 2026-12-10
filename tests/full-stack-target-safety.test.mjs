import assert from "node:assert/strict";
import test from "node:test";
import { authorizeIntegrationEndpoints } from "./full-stack-target-safety.mjs";

const allowedOrigins = "http://127.0.0.1:3187,http://127.0.0.1:5187";
const safe = {
  testMode: "1",
  webBaseUrl: "http://127.0.0.1:3187",
  apiBaseUrl: "http://127.0.0.1:5187",
  allowedOrigins
};

test("accepts only explicitly authorized loopback test endpoints", () => {
  assert.deepEqual(authorizeIntegrationEndpoints(safe), ["http://127.0.0.1:3187", "http://127.0.0.1:5187"]);
});

test("rejects missing test-mode opt-in", () => {
  assert.throws(() => authorizeIntegrationEndpoints({ ...safe, testMode: undefined }), /FULLSTACK_TEST_MODE/);
});

test("rejects remote endpoint hosts even when listed as an origin", () => {
  assert.throws(() => authorizeIntegrationEndpoints({ ...safe, apiBaseUrl: "http://example.test:5187", allowedOrigins: "http://127.0.0.1:3187,http://example.test:5187" }), /loopback host/);
});

test("rejects loopback origins that were not explicitly authorized", () => {
  assert.throws(() => authorizeIntegrationEndpoints({ ...safe, webBaseUrl: "http://localhost:3187" }), /not authorized/);
});

test("rejects endpoint credentials, HTTPS, and path-bearing URLs", () => {
  assert.throws(() => authorizeIntegrationEndpoints({ ...safe, apiBaseUrl: "http://user:pass@127.0.0.1:5187" }), /without credentials/);
  assert.throws(() => authorizeIntegrationEndpoints({ ...safe, apiBaseUrl: "https://127.0.0.1:5187" }), /plain HTTP/);
  assert.throws(() => authorizeIntegrationEndpoints({ ...safe, apiBaseUrl: "http://127.0.0.1:5187/api" }), /plain HTTP/);
});

test("rejects non-loopback origins in the authorization list", () => {
  assert.throws(() => authorizeIntegrationEndpoints({ ...safe, allowedOrigins: `${allowedOrigins},https://production.example` }), /exact loopback HTTP origins/);
});
