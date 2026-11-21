import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin-shell";
import { AdminLifecycleInbox } from "@/components/admin-lifecycle-inbox";
import { isLocale } from "@/i18n/locales";

export const metadata: Metadata = { title: "Contact and newsletter inbox | Siavash Mohammadi", robots: { index: false, follow: false } };

export default async function AdminInboxPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <AdminShell locale={locale} requiredRole="Admin"><AdminLifecycleInbox locale={locale} /></AdminShell>;
}
