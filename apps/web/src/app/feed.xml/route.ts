import { connection } from "next/server";
import { listPublicItems } from "@/content/api-provider";
import { locales } from "@/i18n/locales";

function escapeXml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

export async function GET() {
  await connection();
  try {
    const groups = await Promise.all(locales.map(async (locale) => ({ locale, items: await listPublicItems("Article", locale) })));
    const items = groups.flatMap(({ locale, items }) => items.map((item) => ({ ...item, locale })));
    const configuredOrigin = process.env.PUBLIC_SITE_URL?.trim();
    let origin: string | null = null;
    if (configuredOrigin) {
      try {
        const parsed = new URL(configuredOrigin);
        if (parsed.protocol === "https:" || parsed.protocol === "http:") {
          origin = parsed.origin;
        }
      } catch {
        // Invalid PUBLIC_SITE_URL: published links need an absolute HTTP(S) origin.
      }
    }
    if (items.length && !origin) {
      return new Response("RSS requires PUBLIC_SITE_URL when published articles are available.", { status: 503, headers: { "cache-control": "no-store", "retry-after": "30" } });
    }
    const renderedItems = items.map((item) => {
      const link = `${origin}/${item.locale}/articles/${encodeURIComponent(item.slug)}`;
      const publishedAt = item.publishedAt && Number.isFinite(Date.parse(item.publishedAt)) ? `<pubDate>${new Date(item.publishedAt).toUTCString()}</pubDate>` : "";
      return `<item><title>${escapeXml(item.title)}</title><description>${escapeXml(item.summary ?? "")}</description><link>${escapeXml(link)}</link><guid isPermaLink="false">${escapeXml(`${item.id}:${item.locale}`)}</guid>${publishedAt}</item>`;
    }).join("");
    const selfLink = origin ? `<atom:link href="${escapeXml(`${origin}/feed.xml`)}" rel="self" type="application/rss+xml"/>` : "";
    const body = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Siavash Mohammadi — Articles</title><description>Published articles</description><link>${escapeXml(origin ?? "")}</link>${selfLink}${renderedItems}</channel></rss>`;
    return new Response(body, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
  } catch {
    return new Response("RSS is temporarily unavailable.", { status: 503, headers: { "cache-control": "no-store", "retry-after": "30" } });
  }
}
