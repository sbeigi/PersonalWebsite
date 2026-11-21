import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicEntryTemplate } from "@/components/public-content-templates";
import { publicContentProvider } from "@/content/public-content-provider";
import { isLocale } from "@/i18n/locales";
import { jsonLdScript, localizedMetadata, publicSiteOrigin } from "@/seo/metadata";
import { connection } from "next/server";

export const instant = false;

type RouteParams = Promise<{ locale: string; kind: string; slug: string }>;
type Kind = "projects" | "resources";
function isKind(value: string): value is Kind {
  return value === "projects" || value === "resources";
}

export async function generateMetadata({ params }: { params: RouteParams }): Promise<Metadata> {
  const { locale, kind, slug } = await params;
  if (!isLocale(locale) || !isKind(kind)) return {};
  await connection();
  const entry = await publicContentProvider.get(kind, locale, slug);
  if (!entry || entry.locale !== locale || entry.slug !== slug) return { robots: { index: false, follow: false } };
  const variants = await Promise.all((["fa", "en", "tr"] as const).map(async (variantLocale) => {
    const items = await publicContentProvider.list(kind, variantLocale);
    return [variantLocale, items.find((item) => item.id === entry.id)] as const;
  }));
  const languages = Object.fromEntries(variants.filter(([, variant]) => variant).map(([variantLocale, variant]) => [variantLocale, `/${variantLocale}/${kind}/${variant!.slug}`]));
  return localizedMetadata(locale, `/${kind}/${slug}`, `${entry.seoTitle ?? entry.title} | Siavash Mohammadi`, entry.seoDescription ?? entry.summary, languages);
}

export default async function PublicEntryPage({ params }: { params: RouteParams }) {
  const { locale, kind: value, slug } = await params;
  if (!isLocale(locale) || !isKind(value)) notFound();
  await connection();
  const entry = await publicContentProvider.get(value, locale, slug);
  if (!entry || entry.locale !== locale || entry.slug !== slug) notFound();
  const origin = publicSiteOrigin();
  const canonical = origin ? new URL(`/${locale}/${value}/${slug}`, origin).toString() : undefined;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: entry.title,
    description: entry.summary,
    inLanguage: locale,
    ...(canonical ? { url: canonical } : {}),
  };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} /><PublicEntryTemplate locale={locale} kind={value} entry={entry} /></>;
}
