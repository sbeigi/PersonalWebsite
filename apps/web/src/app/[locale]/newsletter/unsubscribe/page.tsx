import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { LifecycleForm } from "@/components/lifecycle-form";
import { isLocale } from "@/i18n/locales";

export const metadata: Metadata = { title: "Unsubscribe | Siavash Mohammadi", robots: { index: false, follow: false } };

export default async function NewsletterUnsubscribePage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  await connection();
  const token = Array.isArray(query.token) ? query.token[0] : query.token;
  const title = { fa: "لغو اشتراک خبرنامه", en: "Unsubscribe from the newsletter", tr: "Bülten aboneliğini iptal et" }[locale];
  return <main className="account-page container" id="main"><section className="account-card"><h1>{title}</h1><LifecycleForm locale={locale} mode="unsubscribe" tokenValue={token} /></section></main>;
}
