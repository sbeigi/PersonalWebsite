import type { Metadata } from "next";
import { AboutTemplate } from "@/components/public-content-templates";
import { publicContentProvider, publicPageCopy } from "@/content/public-content-provider";
import { isLocale } from "@/i18n/locales";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { localizedMetadata } from "@/seo/metadata";
import { getPublicItem } from "@/content/api-provider";
import { locales } from "@/i18n/locales";

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: value } = await params;
  if (!isLocale(value)) return {};
  await connection();
  const about = await getPublicItem("Page", value, "about");
  if (!about) return { robots: { index: false, follow: false } };
  const variants = await Promise.all(locales.map(async (language) => [language, await getPublicItem("Page", language, "about")] as const));
  const languages = Object.fromEntries(variants.filter(([, item]) => item?.id === about.id).map(([language]) => [language, `/${language}/about`]));
  const title = about.seo?.title ?? about.title ?? publicPageCopy[value].about[value];
  return localizedMetadata(value, "/about", title, about.seo?.description ?? about.summary ?? undefined, languages);
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: value } = await params;
  if (!isLocale(value)) notFound();
  await connection();
  const content = await publicContentProvider.getAbout(value);
  return <AboutTemplate locale={value} content={content} />;
}
