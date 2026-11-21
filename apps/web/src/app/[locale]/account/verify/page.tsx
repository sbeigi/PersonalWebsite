import { notFound } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { isLocale } from "@/i18n/locales";
import { accountMetadata } from "@/seo/account-metadata";
import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? accountMetadata(locale, "verify") : {};
}

export default async function VerifyEmailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ userId?: string | string[]; token?: string | string[] }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  return <AuthForm locale={locale} mode="verify" credentials={{ userId: Array.isArray(query.userId) ? query.userId[0] : query.userId, token: Array.isArray(query.token) ? query.token[0] : query.token }} />;
}
