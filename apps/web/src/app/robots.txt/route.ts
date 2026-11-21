import { connection } from "next/server";

export async function GET() {
  await connection();
  const lines = ["User-agent: *", "Allow: /", "Disallow: /api/", "Disallow: /admin/"];
  const configuredOrigin = process.env.PUBLIC_SITE_URL?.trim();
  if (configuredOrigin) {
    try {
      lines.push(`Sitemap: ${new URL("/sitemap.xml", configuredOrigin).toString()}`);
    } catch {
      // An invalid optional public origin is omitted rather than emitted as a broken URL.
    }
  }
  return new Response(`${lines.join("\n")}\n`, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
