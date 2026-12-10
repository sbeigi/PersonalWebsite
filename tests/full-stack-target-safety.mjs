const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export function authorizeIntegrationEndpoints({ testMode, webBaseUrl, apiBaseUrl, allowedOrigins }) {
  if (testMode !== "1") throw new Error("FULLSTACK_TEST_MODE=1 is required");
  if (!allowedOrigins) throw new Error("FULLSTACK_TEST_ALLOWED_ORIGINS must explicitly authorize test endpoints");

  const allowed = new Set(allowedOrigins.split(",").map((origin) => origin.trim()).filter(Boolean));
  if (allowed.size === 0) throw new Error("at least one explicitly authorized test origin is required");

  const endpoints = [webBaseUrl, apiBaseUrl].map((value, index) => {
    if (!value) throw new Error(index === 0 ? "FULLSTACK_WEB_BASE_URL is required" : "FULLSTACK_API_BASE_URL is required");
    let url;
    try { url = new URL(value); } catch { throw new Error("integration endpoint must be an absolute URL"); }
    if (url.protocol !== "http:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash)
      throw new Error("integration endpoints must be plain HTTP origins without credentials or URL paths");
    if (!LOOPBACK_HOSTS.has(url.hostname.toLowerCase()))
      throw new Error("integration endpoints must use a loopback host");
    if (!allowed.has(url.origin)) throw new Error(`integration endpoint origin is not authorized: ${url.origin}`);
    return url.origin;
  });

  for (const origin of allowed) {
    let url;
    try { url = new URL(origin); } catch { throw new Error("authorized test origins must be valid HTTP origins"); }
    if (url.origin !== origin || url.protocol !== "http:" || !LOOPBACK_HOSTS.has(url.hostname.toLowerCase()))
      throw new Error("authorized integration origins must be exact loopback HTTP origins");
  }

  return endpoints;
}
