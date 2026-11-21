const LOOPBACK = new Set(["localhost", "127.0.0.1", "::1"]);

export function readSecurityTarget(env = process.env) {
  if (env.SECURITY_TEST_MODE !== "1" || env.SECURITY_TEST_ENVIRONMENT !== "Testing") {
    throw new Error("Refusing API security journeys: set SECURITY_TEST_MODE=1 and SECURITY_TEST_ENVIRONMENT=Testing explicitly.");
  }
  if (!env.SECURITY_TEST_BASE_URL) {
    throw new Error("Set SECURITY_TEST_BASE_URL to the local test API URL.");
  }

  let url;
  try {
    url = new URL(env.SECURITY_TEST_BASE_URL);
  } catch {
    throw new Error("SECURITY_TEST_BASE_URL must be an absolute URL.");
  }
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (url.protocol !== "http:" || !LOOPBACK.has(hostname) || !url.port || url.username || url.password || url.search || url.hash) {
    throw new Error("Refusing target: use plain HTTP on an explicit loopback host and port, with no credentials/query/fragment.");
  }
  return url;
}

export class CookieJar {
  #cookies = new Map();

  absorb(headers) {
    const values = headers.getSetCookie?.() ?? (headers.get("set-cookie") ? [headers.get("set-cookie")] : []);
    for (const value of values) {
      const first = value.split(";", 1)[0];
      const separator = first.indexOf("=");
      if (separator < 1) continue;
      const name = first.slice(0, separator).trim();
      const content = first.slice(separator + 1).trim();
      if (!content) this.#cookies.delete(name);
      else this.#cookies.set(name, content);
    }
  }

  header() {
    return [...this.#cookies].map(([name, value]) => `${name}=${value}`).join("; ");
  }
}

export async function apiRequest(baseUrl, path, { jar, method = "GET", json, headers = {}, timeoutMs = 5000 } = {}) {
  const url = new URL(path.replace(/^\//, ""), baseUrl.href.endsWith("/") ? baseUrl : new URL(`${baseUrl.href}/`));
  if (url.origin !== baseUrl.origin) throw new Error(`Refusing cross-origin request to ${url.origin}.`);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const requestHeaders = new Headers(headers);
    const cookie = jar?.header();
    if (cookie) requestHeaders.set("Cookie", cookie);
    let body;
    if (json !== undefined) {
      requestHeaders.set("Content-Type", "application/json");
      body = JSON.stringify(json);
    }
    const response = await fetch(url, { method, headers: requestHeaders, body, redirect: "manual", signal: controller.signal });
    jar?.absorb(response.headers);
    const text = await response.text();
    let parsed;
    try { parsed = text ? JSON.parse(text) : undefined; } catch { parsed = text; }
    return { status: response.status, headers: response.headers, body: parsed };
  } finally {
    clearTimeout(timer);
  }
}

export function requireStatus(result, expected, description) {
  if (!expected.includes(result.status)) {
    throw new Error(`${description}: expected HTTP ${expected.join(" or ")}, received ${result.status}.`);
  }
}
