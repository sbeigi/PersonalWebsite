import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin-shell";
import { AdminContentEditor } from "@/components/admin-content-editor";
import { isLocale } from "@/i18n/locales";

export const metadata: Metadata = { title: "Content management | Siavash Mohammadi", robots: { index: false, follow: false } };

export default async function AdminContentPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <AdminShell locale={locale} requiredRole="Admin"><AdminContentEditor locale={locale} /></AdminShell>;
}
