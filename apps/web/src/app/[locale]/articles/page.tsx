import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticlesListTemplate } from "@/components/articles-list-template";
import { articlesContentProvider } from "@/content/articles-provider";
import { articleUiCopy, isLocale } from "@/i18n/locales";
import { localizedMetadata } from "@/seo/metadata";
import { connection } from "next/server";

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const copy = articleUiCopy[locale];
  return localizedMetadata(locale, "/articles", `${copy.title} | Siavash Mohammadi`, copy.summary);
}

export default async function ArticlesPage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await connection();
  const articles = (await articlesContentProvider.listPublished(locale))
    .filter((article) => article.locale === locale)
    .toSorted((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  return <ArticlesListTemplate locale={locale} articles={articles} />;
}
