import type { PublicMetadata } from "@/content/cms-contract";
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
  seoTitle?: string | null;
  seoDescription?: string | null;
  publishedAt: string;
  updatedAt?: string;
  readingMinutes: number;
  category?: string;
  author?: string;
  metadata?: PublicMetadata;
  imageAlt?: string | null;
  blocks: readonly ArticleBlock[];
}>;

export interface ArticlesContentProvider {
  listPublished(locale: Locale): Promise<readonly PublishedArticle[]>;
  getPublished(locale: Locale, slug: string): Promise<PublishedArticle | null>;
}

function codeSegments(source: string, language: string): readonly Readonly<{ text: string; token: ArticleInlineToken }>[] {
  if (!["csharp", "c#", "cs"].includes(language.toLowerCase())) return [{ text: source, token: "plain" }];
  const expression = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|@"(?:""|[^"])*"|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:abstract|as|async|await|base|bool|break|case|catch|class|const|continue|decimal|default|delegate|do|double|else|enum|event|false|finally|float|for|foreach|if|in|int|interface|internal|is|lock|long|namespace|new|null|object|override|private|protected|public|readonly|record|return|sealed|static|string|struct|switch|this|throw|true|try|using|var|virtual|void|while)\b)/g;
  const segments: { text: string; token: ArticleInlineToken }[] = [];
  let position = 0;
  for (const match of source.matchAll(expression)) {
    const index = match.index;
    if (index > position) segments.push({ text: source.slice(position, index), token: "plain" });
    const token = match[0].startsWith("//") || match[0].startsWith("/*") ? "comment" : match[0].startsWith('"') || match[0].startsWith('@"') || match[0].startsWith("'") ? "string" : "keyword";
    segments.push({ text: match[0], token });
    position = index + match[0].length;
  }
  if (position < source.length) segments.push({ text: source.slice(position), token: "plain" });
  return segments;
}

// This provider intentionally returns no article records until reviewed content
// is published. Implementations must scope queries to the requested locale and
// published state; no draft or other-locale fallback is permitted.
function articleFromApi(item: Awaited<ReturnType<typeof getPublicItem>>, locale: Locale): PublishedArticle | null {
  if (!item || item.locale !== locale || item.kind.toLowerCase() !== "article") return null;
  const localized = (text: string): LocalizedText => ({ fa: locale === "fa" ? text : "", en: locale === "en" ? text : "", tr: locale === "tr" ? text : "" });
  const blocks: ArticleBlock[] = [];
  const chunks = (item.body ?? "").split(/(```[^\n]*\n[\s\S]*?\n```)/g);
  let headingNumber = 0;
  for (const chunk of chunks) {
    if (chunk.startsWith("```")) {
      const lines = chunk.split(/\r?\n/);
      const language = lines[0].slice(3).trim() || "text";
      blocks.push({ type: "code", language: localized(language), segments: codeSegments(lines.slice(1, -1).join("\n"), language) });
      continue;
    }
    for (const text of chunk.split(/\r?\n\s*\r?\n/).map((value) => value.trim()).filter(Boolean)) {
      const heading = /^(#{2,3})\s+([^\n]+)$/.exec(text);
      const lines = text.split(/\r?\n/);
      if (heading) {
        headingNumber += 1;
        blocks.push({ type: "heading", id: `section-${headingNumber}`, level: heading[1].length === 2 ? 2 : 3, text: localized(heading[2]) });
      } else if (lines.every((line) => /^>\s?/.test(line))) {
        blocks.push({ type: "quote", text: localized(lines.map((line) => line.replace(/^>\s?/, "")).join("\n")) });
      } else if (lines.every((line) => /^[-*]\s+/.test(line))) {
        blocks.push({ type: "list", ordered: false, items: lines.map((line) => localized(line.replace(/^[-*]\s+/, ""))) });
      } else if (lines.every((line) => /^\d+\.\s+/.test(line))) {
        blocks.push({ type: "list", ordered: true, items: lines.map((line) => localized(line.replace(/^\d+\.\s+/, ""))) });
      } else if (lines.length >= 2 && /^\|?\s*:?-{3,}/.test(lines[1]) && lines.every((line) => line.includes("|"))) {
        const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => localized(cell.trim()));
        const headers = cells(lines[0]);
        const rows = lines.slice(2).map(cells);
        if (headers.length > 0 && rows.every((row) => row.length === headers.length)) {
          const caption = { fa: "جدول مقاله", en: "Article table", tr: "Makale tablosu" }[locale];
          blocks.push({ type: "table", caption: localized(caption), headers, rows });
        } else {
          blocks.push({ type: "paragraph", text: localized(text) });
        }
      } else {
        blocks.push({ type: "paragraph", text: localized(text) });
      }
    }
  }
  const wordCount = (item.body ?? "").trim().split(/\s+/).filter(Boolean).length;
  return {
    id: item.id,
    locale,
    slug: item.slug,
    title: item.title,
    summary: item.summary ?? "",
    seoTitle: item.seo?.title,
    seoDescription: item.seo?.description,
    publishedAt: item.publishedAt ?? "",
    readingMinutes: Math.ceil(wordCount / 200),
    category: item.metadata?.category?.name ?? item.category ?? undefined,
    author: item.metadata?.authorName ?? undefined,
    updatedAt: item.metadata?.updatedAt,
    imageAlt: item.imageAltText,
    metadata: item.metadata,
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
