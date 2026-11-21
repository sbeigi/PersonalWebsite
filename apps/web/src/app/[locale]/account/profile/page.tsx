import { notFound } from "next/navigation";
import { ReaderProfile } from "@/components/reader-profile";
import { isLocale } from "@/i18n/locales";
import { accountMetadata } from "@/seo/account-metadata";
import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? accountMetadata(locale, "profile") : {};
}

export default async function ProfilePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <ReaderProfile locale={locale} />;
}
