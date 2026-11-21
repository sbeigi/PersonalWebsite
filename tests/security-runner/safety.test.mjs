import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { apiRequest, CookieJar, readSecurityTarget, requireStatus } from "./safety.mjs";

let server;
let baseUrl;

before(async () => {
  server = createServer((request, response) => {
    if (request.url === "/set-cookie") {
      response.writeHead(200, { "Set-Cookie": ["pb.csrf=csrf-value; Path=/; HttpOnly; Secure", "pb.session=session-value; Path=/; HttpOnly; Secure"] });
      response.end(JSON.stringify({ ok: true }));
      return;
    }
    response.writeHead(302, { Location: "/signin" });
    response.end("redirect");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = new URL(`http://127.0.0.1:${server.address().port}/`);
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("target requires both explicit test gates and rejects remote or non-HTTP URLs", () => {
  assert.throws(() => readSecurityTarget({}), /SECURITY_TEST_MODE=1/);
  assert.throws(() => readSecurityTarget({ SECURITY_TEST_MODE: "1", SECURITY_TEST_ENVIRONMENT: "Testing", SECURITY_TEST_BASE_URL: "https://127.0.0.1:8443" }), /plain HTTP/);
  assert.throws(() => readSecurityTarget({ SECURITY_TEST_MODE: "1", SECURITY_TEST_ENVIRONMENT: "Testing", SECURITY_TEST_BASE_URL: "http://example.com:8080" }), /loopback/);
  assert.equal(readSecurityTarget({ SECURITY_TEST_MODE: "1", SECURITY_TEST_ENVIRONMENT: "Testing", SECURITY_TEST_BASE_URL: baseUrl.href }).origin, baseUrl.origin);
  assert.equal(readSecurityTarget({ SECURITY_TEST_MODE: "1", SECURITY_TEST_ENVIRONMENT: "Testing", SECURITY_TEST_BASE_URL: "http://[::1]:5187/" }).hostname, "[::1]");
});

test("cookie jar carries secure cookies without redirect following", async () => {
  const jar = new CookieJar();
  const result = await apiRequest(baseUrl, "set-cookie", { jar });
  assert.equal(result.status, 200);
  assert.match(jar.header(), /pb\.csrf=csrf-value/);
  assert.match(jar.header(), /pb\.session=session-value/);
  const redirect = await apiRequest(baseUrl, "redirect", { jar });
  assert.equal(redirect.status, 302);
  assert.equal(redirect.headers.get("location"), "/signin");
});

test("status assertions fail on unexpected and missing routes", () => {
  assert.doesNotThrow(() => requireStatus({ status: 403 }, [401, 403], "authorization boundary"));
  assert.throws(() => requireStatus({ status: 404 }, [401, 403], "authorization boundary"), /received 404/);
});

test("request helper refuses cross-origin paths", async () => {
  await assert.rejects(() => apiRequest(baseUrl, "http://example.com/"), /cross-origin/);
});
