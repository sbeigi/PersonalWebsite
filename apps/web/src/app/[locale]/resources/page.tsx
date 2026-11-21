import type { Metadata } from "next";
import { CollectionTemplate } from "@/components/public-content-templates";
import { publicContentProvider, publicPageCopy } from "@/content/public-content-provider";
import { isLocale } from "@/i18n/locales";
import { notFound } from "next/navigation";
import { localizedMetadata } from "@/seo/metadata";
import { connection } from "next/server";

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: value } = await params;
  if (!isLocale(value)) return {};
  const title = publicPageCopy[value].resources[value];
  return localizedMetadata(value, "/resources", `${title} | Siavash Mohammadi`);
}

export default async function ResourcesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: value } = await params;
  if (!isLocale(value)) notFound();
  await connection();
  const entries = await publicContentProvider.list("resources", value);
  return <CollectionTemplate locale={value} kind="resources" entries={entries} />;
}
