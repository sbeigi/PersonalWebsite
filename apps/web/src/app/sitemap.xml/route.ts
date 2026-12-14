import { connection } from "next/server";
import { getPublicItem, listPublicItems, ContentServiceUnavailableError, type ApiPublicItem } from "@/content/api-provider";
import { locales, type Locale } from "@/i18n/locales";

function escapeXml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

type KindPath = Readonly<{ kind: "Article" | "Project" | "Resource"; path: string }>;

const kinds: readonly KindPath[] = [
  { kind: "Article", path: "articles" },
  { kind: "Project", path: "projects" },
  { kind: "Resource", path: "resources" },
];

async function listPublished(kindPath: KindPath, locale: Locale): Promise<readonly ApiPublicItem[]> {
  try {
    return await listPublicItems(kindPath.kind, locale);
  } catch {
    throw new ContentServiceUnavailableError(`Content list failed for ${kindPath.kind}/${locale}`);
  }
}

function urlForItem(locale: string, kindPath: KindPath, item: ApiPublicItem): string {
  return `/${locale}/${kindPath.path}/${encodeURIComponent(item.slug)}`;
}

export async function GET() {
  await connection();
  const configuredOrigin = process.env.PUBLIC_SITE_URL?.trim();
  let origin: string | null = null;
  if (configuredOrigin) {
    try {
      const parsed = new URL(configuredOrigin);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        origin = parsed.origin;
      }
    } catch {
      // Invalid PUBLIC_SITE_URL: cannot produce publishable absolute URLs.
    }
  }
  if (!origin) {
    return new Response(
      "Sitemap requires a valid absolute PUBLIC_SITE_URL environment variable.",
      { status: 503, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "retry-after": "30" } },
    );
  }

  const collected: string[] = [];
  try {
    for (const locale of locales) {
      const home = await getPublicItem("Page", locale, "home");
      if (home) {
        collected.push(`${origin}/${locale}`);
      }
      const about = await getPublicItem("Page", locale, "about");
      if (about) {
        collected.push(`${origin}/${locale}/about`);
      }
      for (const kindPath of kinds) {
        const items = await listPublished(kindPath, locale);
        for (const item of items) {
          collected.push(`${origin}${urlForItem(locale, kindPath, item)}`);
        }
      }
    }
  } catch (error) {
    if (error instanceof ContentServiceUnavailableError) {
      return new Response(
        "Sitemap generation failed: content API is unavailable.",
        { status: 503, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "retry-after": "30" } },
      );
    }
    throw error;
  }

  const renderedUrls = collected.map((url) => `<url><loc>${escapeXml(url)}</loc></url>`).join("");
  const body = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${renderedUrls}</urlset>`;
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}
