import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin-shell";
import { AdminMediaManager } from "@/components/admin-media-manager";
import { isLocale } from "@/i18n/locales";

export const metadata: Metadata = { title: "Media management | Siavash Mohammadi", robots: { index: false, follow: false } };

export default async function AdminMediaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <AdminShell locale={locale} requiredRole="Admin"><AdminMediaManager locale={locale} /></AdminShell>;
}
