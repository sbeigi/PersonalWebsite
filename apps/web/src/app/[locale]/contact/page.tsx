import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ServicePageTemplate } from "@/components/service-page-template";
import { publicContentProvider } from "@/content/public-content-provider";
import { isLocale } from "@/i18n/locales";
import { localizedMetadata } from "@/seo/metadata";
import { LifecycleForm } from "@/components/lifecycle-form";
import { shellCopy } from "@/i18n/locales";

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return localizedMetadata(locale, "/contact", `${{ fa: "تماس", en: "Contact", tr: "İletişim" }[locale]} | Siavash Mohammadi`);
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await connection();
  const content = await publicContentProvider.getPage(locale, "contact");
  return <><ServicePageTemplate locale={locale} kind="contact" content={content} /><section className="container lifecycle-section" aria-labelledby="contact-form-title"><h2 id="contact-form-title">{shellCopy[locale].contact}</h2><LifecycleForm locale={locale} mode="contact" /></section></>;
}
