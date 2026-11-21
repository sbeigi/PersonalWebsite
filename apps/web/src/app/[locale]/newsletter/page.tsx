import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServicePageTemplate } from "@/components/service-page-template";
import { isLocale } from "@/i18n/locales";
import { localizedMetadata } from "@/seo/metadata";
import { LifecycleForm } from "@/components/lifecycle-form";
import { shellCopy } from "@/i18n/locales";

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return localizedMetadata(locale, "/newsletter", `${{ fa: "خبرنامه", en: "Newsletter", tr: "Bülten" }[locale]} | Siavash Mohammadi`);
}

export default async function NewsletterPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <><ServicePageTemplate locale={locale} kind="newsletter" content={null} /><section className="container lifecycle-section" aria-labelledby="newsletter-form-title"><h2 id="newsletter-form-title">{shellCopy[locale].newsletter}</h2><LifecycleForm locale={locale} mode="newsletter" /></section></>;
}
