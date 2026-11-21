import type { Locale, LocalizedText } from "@/i18n/locales";
import { getPublicItem, listPublicItems } from "@/content/api-provider";

export type ArticleInlineToken = "plain" | "keyword" | "type" | "string" | "comment";

export type ArticleBlock =
  | Readonly<{ type: "paragraph"; text: LocalizedText }>
  | Readonly<{ type: "heading"; id: string; level: 2 | 3; text: LocalizedText }>
  | Readonly<{ type: "quote"; text: LocalizedText; attribution?: LocalizedText }>
  | Readonly<{ type: "list"; ordered: boolean; items: readonly LocalizedText[] }>
  | Readonly<{
      type: "code";
      language: LocalizedText;
      segments: readonly Readonly<{ text: string; token: ArticleInlineToken }>[];
    }>
  | Readonly<{
      type: "table";
      caption: LocalizedText;
      headers: readonly LocalizedText[];
      rows: readonly (readonly LocalizedText[])[];
    }>;

export type PublishedArticle = Readonly<{
  id: string;
  locale: Locale;
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
  updatedAt?: string;
  readingMinutes: number;
  category?: string;
  author?: string;
  blocks: readonly ArticleBlock[];
}>;

export interface ArticlesContentProvider {
  listPublished(locale: Locale): Promise<readonly PublishedArticle[]>;
  getPublished(locale: Locale, slug: string): Promise<PublishedArticle | null>;
}

// This provider intentionally returns no article records until reviewed content
// is published. Implementations must scope queries to the requested locale and
// published state; no draft or other-locale fallback is permitted.
function articleFromApi(item: Awaited<ReturnType<typeof getPublicItem>>, locale: Locale): PublishedArticle | null {
  if (!item || item.locale !== locale || item.kind.toLowerCase() !== "article") return null;
  const localized = (text: string): LocalizedText => ({ fa: locale === "fa" ? text : "", en: locale === "en" ? text : "", tr: locale === "tr" ? text : "" });
  const blocks: ArticleBlock[] = (item.body ?? "")
    .split(/\r?\n\s*\r?\n/)
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text) => ({ type: "paragraph", text: localized(text) }));
  const wordCount = (item.body ?? "").trim().split(/\s+/).filter(Boolean).length;
  return {
    id: item.id,
    locale,
    slug: item.slug,
    title: item.title,
    summary: item.summary ?? "",
    publishedAt: item.publishedAt ?? "",
    readingMinutes: Math.ceil(wordCount / 200),
    blocks,
  };
}

export const articlesContentProvider: ArticlesContentProvider = {
  async listPublished(locale) {
    const items = await listPublicItems("Article", locale);
    return items.map((item) => articleFromApi(item, locale)).filter((item): item is PublishedArticle => item !== null);
  },
  async getPublished(locale, slug) {
    return articleFromApi(await getPublicItem("Article", locale, slug), locale);
  },
};
