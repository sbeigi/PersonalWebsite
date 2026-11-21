import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin-shell";
import { AdminModeration } from "@/components/admin-moderation";
import { isLocale } from "@/i18n/locales";

export const metadata: Metadata = { title: "Comment moderation | Siavash Mohammadi", robots: { index: false, follow: false } };

export default async function AdminModerationPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <AdminShell locale={locale} requiredRole="Moderator"><AdminModeration locale={locale} /></AdminShell>;
}
