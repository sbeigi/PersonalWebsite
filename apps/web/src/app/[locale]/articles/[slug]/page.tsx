import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleDetailTemplate } from "@/components/article-detail-template";
import { articlesContentProvider } from "@/content/articles-provider";
import { isLocale } from "@/i18n/locales";
import { jsonLdScript, localizedMetadata } from "@/seo/metadata";
import { connection } from "next/server";

export const instant = false;

type ArticleParams = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: Readonly<{ params: ArticleParams }>): Promise<Metadata> {
  const { locale: value, slug } = await params;
  if (!isLocale(value)) return {};
  await connection();
  const article = await articlesContentProvider.getPublished(value, slug);
  if (!article || article.locale !== value || article.slug !== slug) return { robots: { index: false, follow: false } };

  const variants = await Promise.all((["fa", "en", "tr"] as const).map(async (locale) => {
    const items = await articlesContentProvider.listPublished(locale);
    return [locale, items.find((item) => item.id === article.id)] as const;
  }));
  const languages = Object.fromEntries(
    variants.filter(([, variant]) => variant).map(([locale, variant]) => [locale, `/${locale}/articles/${variant!.slug}`]),
  );
  return localizedMetadata(value, `/articles/${slug}`, `${article.seoTitle ?? article.title} | Siavash Mohammadi`, article.seoDescription ?? article.summary, languages);
}

export default async function ArticlePage({ params }: Readonly<{ params: ArticleParams }>) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  await connection();
  const article = await articlesContentProvider.getPublished(locale, slug);
  if (!article || article.locale !== locale || article.slug !== slug) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.summary,
    ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
    ...(article.updatedAt ? { dateModified: article.updatedAt } : {}),
    inLanguage: locale,
  };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} /><ArticleDetailTemplate locale={locale} article={article} /></>;
}
