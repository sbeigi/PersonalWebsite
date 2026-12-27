"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { Locale } from "@/i18n/locales";

type AdminUser = Readonly<{ roles: readonly string[] }>;
const labels = {
  fa: { title: "مدیریت محتوا", loading: "در حال بررسی دسترسی…", denied: "برای این بخش دسترسی مدیریتی لازم است.", unavailable: "سرویس حساب در دسترس نیست.", login: "ورود", content: "محتوا", media: "رسانه", moderation: "مدیریت دیدگاه‌ها", inbox: "پیام‌ها و خبرنامه", analytics: "آمار و SEO", home: "خانهٔ مدیریت", mfa: "برای عملیات مدیریتی، ورود چندمرحله‌ای لازم است." },
  en: { title: "Content administration", loading: "Checking access…", denied: "Administrator access is required for this area.", unavailable: "The account service is unavailable.", login: "Sign in", content: "Content", media: "Media", moderation: "Comment moderation", inbox: "Contact and newsletter", analytics: "Analytics and SEO", home: "Admin home", mfa: "Multi-factor sign-in is required for administrative actions." },
  tr: { title: "İçerik yönetimi", loading: "Erişim denetleniyor…", denied: "Bu bölüm için yönetici erişimi gerekir.", unavailable: "Hesap hizmeti kullanılamıyor.", login: "Giriş yap", content: "İçerik", media: "Medya", moderation: "Yorum denetimi", inbox: "İletişim ve bülten", analytics: "İstatistik ve SEO", home: "Yönetim ana sayfası", mfa: "Yönetim işlemleri için çok faktörlü giriş gerekir." },
} as const;

export function AdminShell({ locale, requiredRole, children }: Readonly<{ locale: Locale; requiredRole?: "Admin" | "Moderator"; children: ReactNode }>) {
  const text = labels[locale];
  const [state, setState] = useState<"loading" | "denied" | "unavailable" | "allowed">("loading");
  const [roles, setRoles] = useState<readonly string[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/backend/auth/me", { cache: "no-store" }).then(async (response) => {
      if (!active) return;
      if (response.status === 401) { setState("denied"); return; }
      if (!response.ok) { setState(response.status === 403 ? "denied" : "unavailable"); return; }
      const user = await response.json() as AdminUser;
      if (!active) return;
      setRoles(user.roles ?? []);
      const permitted = requiredRole === "Moderator" ? user.roles?.some((role) => role === "Admin" || role === "Moderator") : user.roles?.includes("Admin");
      setState(permitted ? "allowed" : "denied");
    }).catch(() => { if (active) setState("unavailable"); });
    return () => { active = false; };
  }, [requiredRole]);

  if (state !== "allowed") {
    const message = state === "loading" ? text.loading : state === "unavailable" ? text.unavailable : text.denied;
    return <main className="admin-page container" id="main"><section className="account-card" role={state === "denied" ? "status" : "alert"}><h1>{text.title}</h1><p>{message}</p>{state === "denied" && <Link href={`/${locale}/account/login`}>{text.login}</Link>}</section></main>;
  }

  return (
    <main className="admin-page container" id="main">
      <header className="admin-header"><div><p className="section-label">{roles.join(" · ")}</p><h1>{text.title}</h1><p className="admin-mfa-note">{text.mfa}</p></div></header>
      <nav className="admin-nav" aria-label={text.title}>
        <Link href={`/${locale}/admin`}>{text.home}</Link>
        {roles.includes("Admin") && <><Link href={`/${locale}/admin/content`}>{text.content}</Link><Link href={`/${locale}/admin/media`}>{text.media}</Link><Link href={`/${locale}/admin/inbox`}>{text.inbox}</Link><Link href={`/${locale}/admin/analytics`}>{text.analytics}</Link></>}
        {(roles.includes("Admin") || roles.includes("Moderator")) && <Link href={`/${locale}/admin/moderation`}>{text.moderation}</Link>}
      </nav>
      {children}
    </main>
  );
}
