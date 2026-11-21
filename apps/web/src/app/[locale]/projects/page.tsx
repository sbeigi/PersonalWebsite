import { CollectionTemplate } from "@/components/public-content-templates";
import { publicContentProvider, publicPageCopy } from "@/content/public-content-provider";
import { isLocale } from "@/i18n/locales";
import { notFound } from "next/navigation";
import { localizedMetadata } from "@/seo/metadata";
import { connection } from "next/server";
import type { Metadata } from "next";

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: value } = await params;
  if (!isLocale(value)) return {};
  const title = publicPageCopy[value].projects[value];
  return localizedMetadata(value, "/projects", `${title} | Siavash Mohammadi`);
}

export default async function ProjectsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: value } = await params;
  if (!isLocale(value)) notFound();
  await connection();
  const entries = await publicContentProvider.list("projects", value);
  return <CollectionTemplate locale={value} kind="projects" entries={entries} />;
}
