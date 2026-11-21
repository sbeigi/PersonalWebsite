import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { isLocale } from "@/i18n/locales";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin | Siavash Mohammadi", robots: { index: false, follow: false } };

export default async function AdminHomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <AdminShell locale={locale} requiredRole="Moderator"><section className="admin-summary"><h2>{locale === "fa" ? "ابزارهای مدیریت" : locale === "tr" ? "Yönetim araçları" : "Administration tools"}</h2><p>{locale === "fa" ? "دسترسی‌ها و همهٔ تغییرات مدیریتی در API کنترل و ثبت می‌شوند." : locale === "tr" ? "Yetkiler ve yönetim değişiklikleri API tarafından denetlenir ve kaydedilir." : "The API enforces and records all administrative changes."}</p></section></AdminShell>;
}
