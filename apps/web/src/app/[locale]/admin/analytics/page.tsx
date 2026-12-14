import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin-shell";
import { AdminAnalyticsDashboard } from "@/components/admin-analytics-dashboard";
import { isLocale } from "@/i18n/locales";

export const metadata: Metadata = { title: "Analytics and SEO | Siavash Mohammadi", robots: { index: false, follow: false } };

export default async function AdminAnalyticsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <AdminShell locale={locale} requiredRole="Admin"><AdminAnalyticsDashboard locale={locale} /></AdminShell>;
}
