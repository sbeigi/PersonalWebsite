import assert from "node:assert/strict";
import { authorizeIntegrationEndpoints } from "./full-stack-target-safety.mjs";

const webBase = (process.env.FULLSTACK_WEB_BASE_URL ?? "http://127.0.0.1:3187").replace(/\/$/, "");
const apiBase = (process.env.FULLSTACK_API_BASE_URL ?? "http://127.0.0.1:5187").replace(/\/$/, "");
authorizeIntegrationEndpoints({
  testMode: process.env.FULLSTACK_TEST_MODE,
  webBaseUrl: webBase,
  apiBaseUrl: apiBase,
  allowedOrigins: process.env.FULLSTACK_TEST_ALLOWED_ORIGINS
});
const username = process.env.FULLSTACK_TEST_USERNAME;
const password = process.env.FULLSTACK_TEST_PASSWORD;
const slug = process.env.FULLSTACK_TEST_SLUG;
const expectedTitle = process.env.FULLSTACK_TEST_TITLE;
const expectSecureCookie = process.env.FULLSTACK_EXPECT_SECURE_COOKIE === "true";
assert.ok(username && password && slug && expectedTitle, "fixture username, password, slug, and title are required");

const cookies = new Map();
let assertions = 0;
function check(condition, message) {
  assert.ok(condition, message);
  assertions += 1;
  console.log(`PASS ${message}`);
}

function cookieHeader() {
  return [...cookies].map(([name, value]) => `${name}=${value}`).join("; ");
}

function storeCookies(response) {
  for (const header of response.headers.getSetCookie()) {
    const [pair, ...attributes] = header.split(";");
    const separator = pair.indexOf("=");
    if (separator < 1) continue;
    const name = pair.slice(0, separator).trim();
    const value = pair.slice(separator + 1).trim();
    if (!value || attributes.some((attribute) => /^\s*max-age=0\s*$/i.test(attribute))) cookies.delete(name);
    else cookies.set(name, value);
  }
}

async function request(path, { base = webBase, method = "GET", body, csrf, includeCookies = true } = {}) {
  const headers = new Headers({ accept: "application/json, text/html" });
  if (includeCookies && cookies.size) headers.set("cookie", cookieHeader());
  if (base === webBase && ["POST", "PATCH", "PUT", "DELETE"].includes(method)) headers.set("origin", webBase);
  if (csrf) headers.set("x-csrf-token", csrf);
  if (body !== undefined) headers.set("content-type", "application/json");
  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    redirect: "manual",
    signal: AbortSignal.timeout(10_000)
  });
  storeCookies(response);
  return response;
}

const live = await request("/health/live", { base: apiBase, includeCookies: false });
check(live.status === 200, "API liveness is available in the local runtime");
const ready = await request("/health/ready", { base: apiBase, includeCookies: false });
check(ready.status === 200, "API readiness confirms the PostgreSQL connection");

const page = await request(`/en/articles/${encodeURIComponent(slug)}`, { includeCookies: false });
const html = await page.text();
check(page.status === 200, "Next.js renders a published article from the real API and PostgreSQL");
check(html.includes(expectedTitle) && html.includes("F0 FULL STACK PUBLICATION MARKER"), "server-rendered article contains the PostgreSQL fixture title and body");

const csrfResponse = await request("/api/backend/auth/csrf");
let csrf = (await csrfResponse.json()).token;
check(csrfResponse.status === 200 && typeof csrf === "string" && csrf.length > 10, "BFF obtains an API CSRF token");
const csrfCookie = csrfResponse.headers.getSetCookie().find((header) => header.startsWith("pb.csrf="));
check(Boolean(csrfCookie) && /httponly/i.test(csrfCookie) && /samesite=lax/i.test(csrfCookie), "CSRF cookie is HttpOnly and SameSite=Lax");

const rejectedLogin = await request("/api/backend/auth/login", {
  method: "POST",
  body: { identifier: username, password }
});
check(rejectedLogin.status === 400, "BFF/API reject a state-changing request without the CSRF header");

const login = await request("/api/backend/auth/login", {
  method: "POST",
  body: { identifier: username, password },
  csrf
});
const loginBody = await login.json();
check(login.status === 200 && loginBody.userName === username && loginBody.emailVerified === true, "reader logs in through the Next.js BFF");
const sessionCookie = login.headers.getSetCookie().find((header) => header.startsWith("pb.session="));
check(Boolean(sessionCookie) && /httponly/i.test(sessionCookie) && /samesite=lax/i.test(sessionCookie) && !/\bdomain=/i.test(sessionCookie), "session cookie is HttpOnly, host-only, and SameSite=Lax");
check(/\bsecure\b/i.test(sessionCookie) === expectSecureCookie, "session cookie Secure flag matches the selected local runtime policy");

const profile = await request("/api/backend/auth/me");
const profileBody = await profile.json();
check(profile.status === 200 && profileBody.userName === username, "BFF forwards the session cookie to the authenticated reader profile");

const authenticatedCsrfResponse = await request("/api/backend/auth/csrf");
csrf = (await authenticatedCsrfResponse.json()).token;
check(authenticatedCsrfResponse.status === 200 && typeof csrf === "string" && csrf.length > 10, "BFF issues a fresh CSRF token for the authenticated session");

const update = await request("/api/backend/auth/me", {
  method: "PATCH",
  body: { displayName: "F0 BFF Verified Reader" },
  csrf
});
const updateBody = await update.json();
check(update.status === 200 && updateBody.displayName === "F0 BFF Verified Reader", "authenticated profile update passes BFF CSRF and persists through the API");

const logout = await request("/api/backend/auth/logout", { method: "POST", csrf });
check(logout.status === 204, "reader logs out through the BFF");
const afterLogout = await request("/api/backend/auth/me");
check(afterLogout.status === 401, "BFF session is revoked after logout");

console.log(`PASS ${assertions} full-stack assertions`);
