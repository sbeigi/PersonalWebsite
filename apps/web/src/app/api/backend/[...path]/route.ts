import { NextRequest, NextResponse } from "next/server";

type RouteContext = Readonly<{ params: Promise<{ path: string[] }> }>;
const JSON_BODY_LIMIT = 1024 * 1024;
const MULTIPART_BODY_LIMIT = 26 * 1024 * 1024;

export async function readBoundedBody(request: NextRequest, limit: number): Promise<Buffer | null> {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > limit) return null;
  const reader = request.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks: Buffer[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        // A cancel failure must not convert an intentional overflow into a 503;
        // the caller maps a null body to HTTP 413 regardless of cancel outcome.
        await reader.cancel().catch(() => { /* intentional */ });
        return null;
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, total);
}

function allowed(method: string, path: string[]) {
  const route = path.join("/");
  if (route === "auth/csrf") return method === "GET";
  if (route === "auth/me") return method === "GET" || method === "PATCH";
  if (route === "auth/notifications/preferences") return method === "GET" || method === "PUT";
  if (route === "analytics/page-view") return method === "POST";
  if (route === "admin/analytics/summary" || route === "admin/seo") return method === "GET";
  if (route === "auth/2fa/setup") return method === "POST";
  if (["auth/2fa/enable", "auth/2fa/disable"].includes(route)) return method === "POST";
  if (route === "auth/sessions") return method === "GET";
  if (/^auth\/sessions\/[0-9a-f-]{36}$/i.test(route)) return method === "DELETE";
  if (["auth/register", "auth/verify-email", "auth/login", "auth/login/2fa", "auth/logout", "auth/password/forgot", "auth/password/reset", "newsletter/subscribe", "newsletter/confirm", "newsletter/unsubscribe", "contact"].includes(route)) return method === "POST";
  if (route === "content") return method === "GET" || method === "POST";
  const guid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
  const taxonomy = "admin/taxonomy/(categories|tags|series)";
  if (new RegExp(`^${taxonomy}$`).test(route)) return method === "GET" || method === "POST";
  if (new RegExp(`^${taxonomy}/${guid}$`, "i").test(route)) return ["GET", "PUT", "DELETE"].includes(method);
  if (new RegExp(`^content/${guid}/shared$`, "i").test(route)) return method === "PUT";
  if (new RegExp(`^content/${guid}/(fa|en|tr)/(article|structured)$`, "i").test(route)) return method === "GET" || method === "PUT";
  if (new RegExp(`^content/${guid}/(fa|en|tr)/revisions/${guid}/restore$`, "i").test(route)) return method === "POST";
  if (new RegExp(`^admin/resources/${guid}/versions$`, "i").test(route)) return method === "GET";
  if (route === "admin/comments") return method === "GET";
  if (route === "admin/comments/moderate-bulk") return method === "POST";
  if (route === "admin/contact" || route === "admin/contact/retention-preview" || route === "admin/newsletter") return method === "GET";
  if (/^admin\/contact\/[0-9a-f-]{36}$/i.test(route)) return method === "DELETE";
  if (/^admin\/comments\/[0-9a-f-]{36}\/moderate$/i.test(route)) return method === "POST";
  if (route === "admin/media") return method === "GET" || method === "POST";
  if (/^admin\/media\/[0-9a-f-]{36}$|^admin\/media\/[0-9a-f-]{36}\/archive$/i.test(route)) return method === "PUT" || (method === "POST" && route.endsWith("/archive"));
  if (/^admin\/media\/[0-9a-f-]{36}\/download$/i.test(route)) return method === "GET";
  if (/^public\/content\/[0-9a-f-]{36}\/(fa|en|tr)\/comments$/i.test(route)) return method === "GET";
  if (/^content\/[0-9a-f-]{36}\/(fa|en|tr)\/comments$/i.test(route)) return method === "POST";
  if (/^content\/[0-9a-f-]{36}\/(fa|en|tr)$/i.test(route)) return method === "GET" || method === "PUT" || method === "POST";
  if (/^content\/[0-9a-f-]{36}\/(fa|en|tr)\/revisions$/i.test(route)) return method === "GET";
  if (/^content\/[0-9a-f-]{36}\/(fa|en|tr)\/(preview-token|publish|unpublish|archive|restore)$/i.test(route)) return method === "POST";
  if (/^public\/media\/[0-9a-f-]{36}$/i.test(route)) return method === "GET";
  if (/^public\/resources\/[0-9a-f-]{36}\/downloads(?:\/[0-9a-f-]{36})?$/i.test(route)) return method === "GET";
  if (/^preview\/[0-9a-f-]{36}\/(fa|en|tr)$/i.test(route)) return method === "GET";
  return false;
}

async function forward(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const method = request.method.toUpperCase();
  if (!allowed(method, path)) return NextResponse.json({ error: "not_found" }, { status: 404, headers: { "cache-control": "no-store" } });
  const configuredBase = process.env.API_BASE_URL?.trim().replace(/\/$/, "");
  if (!configuredBase) return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: { "cache-control": "no-store", "retry-after": "30" } });
  let base: URL;
  try {
    base = new URL(configuredBase);
    if (!(base.protocol === "http:" || base.protocol === "https:") || base.username || base.password || base.pathname !== "/" || base.search || base.hash) throw new Error("invalid_api_base");
  } catch {
    return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: { "cache-control": "no-store", "retry-after": "30" } });
  }

  const target = new URL(`/api/v1/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`, base);
  const headers = new Headers();
  for (const name of ["accept", "content-type", "cookie", "origin", "x-csrf-token", "if-match", "if-match-shared", "range"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  try {
    let body: Buffer | undefined;
    if (method !== "GET" && method !== "HEAD") {
      const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
      const isMediaUpload = path.join("/") === "admin/media" && method === "POST" && contentType.startsWith("multipart/form-data;");
      body = await readBoundedBody(request, isMediaUpload ? MULTIPART_BODY_LIMIT : JSON_BODY_LIMIT) ?? undefined;
      if (!body) return NextResponse.json({ error: "request_body_too_large" }, { status: 413, headers: { "cache-control": "no-store" } });
    }
    const upstream = await fetch(target, {
      method,
      headers,
      ...(body === undefined ? {} : { body: Uint8Array.from(body) }),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    if (upstream.status >= 300 && upstream.status < 400) {
      return NextResponse.json({ error: "upstream_redirect_rejected" }, { status: 502, headers: { "cache-control": "no-store" } });
    }
    const responseHeaders = new Headers({ "cache-control": "no-store" });
    for (const name of ["content-type", "content-disposition", "content-range", "accept-ranges", "x-content-type-options", "retry-after", "www-authenticate", "etag"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    const location = upstream.headers.get("location");
    if (upstream.status === 201 && location?.startsWith("/api/v1/")) {
      const created = new URL(location, base);
      const createdPath = created.pathname.slice("/api/v1/".length).split("/");
      if (created.origin === base.origin && !created.search && !created.hash && allowed("GET", createdPath)) {
        responseHeaders.set("location", `/api/backend/${createdPath.join("/")}`);
      }
    }
    for (const cookie of upstream.headers.getSetCookie()) responseHeaders.append("set-cookie", cookie);
    return new NextResponse(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: { "cache-control": "no-store", "retry-after": "30" } });
  }
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const PUT = forward;
export const DELETE = forward;
