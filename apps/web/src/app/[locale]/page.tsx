import { isLocale } from "@/i18n/locales";
import { notFound } from "next/navigation";
import { HomeTemplate } from "@/components/home-template";
import { getHomeContent } from "@/content/home-provider";

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const content = await getHomeContent(locale);
  return <HomeTemplate locale={locale} content={content} available={content.available} />;
}
