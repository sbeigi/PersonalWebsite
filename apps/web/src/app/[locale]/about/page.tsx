import type { Metadata } from "next";
import { AboutTemplate } from "@/components/public-content-templates";
import { publicContentProvider, publicPageCopy } from "@/content/public-content-provider";
import { isLocale } from "@/i18n/locales";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { localizedMetadata } from "@/seo/metadata";

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: value } = await params;
  if (!isLocale(value)) return {};
  const title = publicPageCopy[value].about[value];
  return localizedMetadata(value, "/about", `${title} | Siavash Mohammadi`);
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: value } = await params;
  if (!isLocale(value)) notFound();
  await connection();
  const content = await publicContentProvider.getAbout(value);
  return <AboutTemplate locale={value} content={content} />;
}
