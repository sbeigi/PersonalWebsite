import { isLocale, locales, shellCopy } from "@/i18n/locales";
import { notFound } from "next/navigation";
import { HomeTemplate } from "@/components/home-template";
import { getHomeContent } from "@/content/home-provider";
import { ContentServiceUnavailableError, getPublicItem } from "@/content/api-provider";
import { localizedMetadata } from "@/seo/metadata";
import { connection } from "next/server";
import type { Metadata } from "next";
import { PageViewTracker } from "@/components/page-view-tracker";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  await connection();
  let home: Awaited<ReturnType<typeof getPublicItem>>;
  try {
    home = await getPublicItem("Page", locale, "home");
  } catch (error) {
    if (!(error instanceof ContentServiceUnavailableError)) throw error;
    return localizedMetadata(locale, "", shellCopy[locale].home, undefined, { [locale]: `/${locale}` });
  }
  if (!home) return { robots: { index: false, follow: false } };
  const variants = await Promise.all(locales.map(async (language) => [language, await getPublicItem("Page", language, "home")] as const));
  const languages = Object.fromEntries(variants.filter(([, item]) => item?.id === home.id).map(([language]) => [language, `/${language}`]));
  return localizedMetadata(locale, "", home.seo?.title ?? home.title, home.seo?.description ?? home.summary ?? undefined, languages);
}

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const content = await getHomeContent(locale);
  return <>{content.hero && <PageViewTracker kind="Page" locale={locale} slug="home" />}<HomeTemplate locale={locale} content={content} available={content.available} /></>;
}
