import { notFound } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { isLocale } from "@/i18n/locales";
import { accountMetadata } from "@/seo/account-metadata";
import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? accountMetadata(locale, "login") : {};
}

export default async function LoginPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ returnTo?: string | string[] }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { returnTo } = await searchParams;
  const destination = typeof returnTo === "string" && returnTo.startsWith(`/${locale}/`) && !returnTo.includes("\\") && !/[\u0000-\u001f]/.test(returnTo) ? returnTo : undefined;
  return <AuthForm locale={locale} mode="login" returnTo={destination} />;
}
