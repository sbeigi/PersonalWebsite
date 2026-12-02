"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/locales";

type Profile = Readonly<{ id: string; userName: string; displayName: string; emailVerified: boolean }>;
type Preferences = Readonly<{ replyNotificationsEnabled: boolean }>;
type Session = Readonly<{ id: string; createdAt: string; expiresAt: string; current: boolean }>;

const copy = {
  fa: { title: "حساب من", loading: "در حال بارگذاری…", signIn: "برای مشاهدهٔ حساب وارد شوید.", display: "نام نمایشی", username: "نام کاربری", verified: "ایمیل تأیید شده", unverified: "ایمیل تأیید نشده", save: "ذخیرهٔ تغییرات", replies: "دریافت اعلان برای پاسخ‌ها", savePreferences: "ذخیرهٔ ترجیحات اعلان", logout: "خروج", saved: "تغییرات ذخیره شد.", unavailable: "اطلاعات حساب موقتاً در دسترس نیست.", failure: "درخواست کامل نشد.", notifications: "اعلان‌های حساب", newsletterNote: "ترجیحات خبرنامه جداگانه مدیریت می‌شود.", mfa: "تأیید دو مرحله‌ای", currentPassword: "رمز عبور فعلی", setupMfa: "راه‌اندازی برنامهٔ تأیید", authenticator: "کلید راه‌اندازی برنامه", mfaCode: "کد برنامهٔ تأیید", confirmMfa: "تأیید و فعال‌سازی", recoveryCodes: "کدهای بازیابی یک‌بارنمایش", relogin: "نشست‌ها باطل شدند؛ برای ادامه دوباره وارد شوید.",
  },
  en: { title: "My account", loading: "Loading…", signIn: "Sign in to view your account.", display: "Display name", username: "Username", verified: "Email verified", unverified: "Email not verified", save: "Save changes", replies: "Receive notifications for replies", savePreferences: "Save notification preferences", logout: "Sign out", saved: "Changes saved.", unavailable: "Account details are temporarily unavailable.", failure: "The request could not be completed.", notifications: "Account notifications", newsletterNote: "Newsletter consent is managed separately.", mfa: "Two-factor authentication", currentPassword: "Current password", setupMfa: "Set up authenticator app", authenticator: "Authenticator setup key", mfaCode: "Authenticator code", confirmMfa: "Verify and enable", recoveryCodes: "One-time recovery codes", relogin: "Sessions were revoked. Sign in again to continue.",
  },
  tr: { title: "Hesabım", loading: "Yükleniyor…", signIn: "Hesabınızı görmek için giriş yapın.", display: "Görünen ad", username: "Kullanıcı adı", verified: "E-posta doğrulandı", unverified: "E-posta doğrulanmadı", save: "Değişiklikleri kaydet", replies: "Yanıt bildirimlerini al", savePreferences: "Bildirim tercihlerini kaydet", logout: "Çıkış yap", saved: "Değişiklikler kaydedildi.", unavailable: "Hesap bilgileri geçici olarak kullanılamıyor.", failure: "İstek tamamlanamadı.", notifications: "Hesap bildirimleri", newsletterNote: "Bülten izni ayrı yönetilir.", mfa: "İki aşamalı doğrulama", currentPassword: "Mevcut parola", setupMfa: "Kimlik doğrulama uygulamasını kur", authenticator: "Uygulama kurulum anahtarı", mfaCode: "Kimlik doğrulama kodu", confirmMfa: "Doğrula ve etkinleştir", recoveryCodes: "Tek kullanımlık kurtarma kodları", relogin: "Oturumlar iptal edildi. Devam etmek için tekrar giriş yapın.",
  },
} as const;

export function ReaderProfile({ locale }: Readonly<{ locale: Locale }>) {
  const text = copy[locale];
  const [profile, setProfile] = useState<Profile | null>(null);
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [mfaPassword, setMfaPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaKey, setMfaKey] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<readonly string[]>([]);
  const [sessions, setSessions] = useState<readonly Session[] | null>(null);
  const sessionText = {
    fa: { title: "نشست‌های فعال", show: "نمایش نشست‌ها", current: "نشست فعلی", revoke: "لغو نشست", created: "زمان ورود", expires: "انقضا", empty: "نشست فعالی یافت نشد." },
    en: { title: "Active sessions", show: "Show sessions", current: "Current session", revoke: "Revoke session", created: "Signed in", expires: "Expires", empty: "No active sessions found." },
    tr: { title: "Etkin oturumlar", show: "Oturumları göster", current: "Geçerli oturum", revoke: "Oturumu sonlandır", created: "Giriş zamanı", expires: "Bitiş zamanı", empty: "Etkin oturum bulunamadı." },
  }[locale];

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/backend/auth/me", { cache: "no-store" }),
      fetch("/api/backend/auth/notifications/preferences", { cache: "no-store" }),
    ]).then(async ([profileResponse, preferencesResponse]) => {
      if (!active) return;
      if (profileResponse.status === 401) {
        setProfile(null);
      } else if (profileResponse.ok) {
        setProfile(await profileResponse.json());
      } else {
        setError(text.unavailable);
      }
      if (preferencesResponse.ok) setPreferences(await preferencesResponse.json());
      setLoading(false);
    }).catch(() => {
      if (active) {
        setError(text.unavailable);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [text.unavailable]);

  async function csrfToken() {
    const response = await fetch("/api/backend/auth/csrf", { cache: "no-store" });
    if (!response.ok) throw new Error("csrf_unavailable");
    return (await response.json() as { token: string }).token;
  }

  async function updateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setStatus("");
    const form = new FormData(event.currentTarget);
    try {
      const token = await csrfToken();
      const response = await fetch("/api/backend/auth/me", { method: "PATCH", headers: { "content-type": "application/json", "x-csrf-token": token }, body: JSON.stringify({ displayName: form.get("displayName") }), cache: "no-store" });
      if (!response.ok) throw new Error("profile_update_failed");
      setProfile(await response.json()); setStatus(text.saved);
    } catch { setError(text.failure); }
  }

  async function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!preferences) return;
    setError(""); setStatus("");
    try {
      const token = await csrfToken();
      const response = await fetch("/api/backend/auth/notifications/preferences", { method: "PUT", headers: { "content-type": "application/json", "x-csrf-token": token }, body: JSON.stringify(preferences), cache: "no-store" });
      if (!response.ok) throw new Error("preferences_update_failed");
      setPreferences(await response.json()); setStatus(text.saved);
    } catch { setError(text.failure); }
  }

  async function signOut() {
    setError("");
    try {
      const token = await csrfToken();
      const response = await fetch("/api/backend/auth/logout", { method: "POST", headers: { "x-csrf-token": token }, cache: "no-store" });
      if (!response.ok) throw new Error("sign_out_failed");
      setProfile(null);
    } catch { setError(text.failure); }
  }

  async function loadSessions() {
    setError("");
    try {
      const response = await fetch("/api/backend/auth/sessions", { cache: "no-store" });
      if (!response.ok) throw new Error("sessions_unavailable");
      const items = await response.json() as Session[];
      if (!Array.isArray(items)) throw new Error("sessions_invalid");
      setSessions(items);
    } catch { setError(text.unavailable); }
  }

  async function revokeSession(session: Session) {
    setError("");
    try {
      const token = await csrfToken();
      const response = await fetch(`/api/backend/auth/sessions/${encodeURIComponent(session.id)}`, { method: "DELETE", headers: { "x-csrf-token": token }, cache: "no-store" });
      if (!response.ok) throw new Error("session_revoke_failed");
      if (session.current) {
        setProfile(null);
        setSessions(null);
      } else {
        setSessions((items) => items?.filter((item) => item.id !== session.id) ?? null);
      }
    } catch { setError(text.failure); }
  }

  async function setupMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setStatus("");
    try {
      const token = await csrfToken();
      const response = await fetch("/api/backend/auth/2fa/setup", { method: "POST", headers: { "content-type": "application/json", "x-csrf-token": token }, body: JSON.stringify({ currentPassword: mfaPassword }), cache: "no-store" });
      if (!response.ok) throw new Error("mfa_setup_failed");
      const result = await response.json() as { sharedKey: string };
      setMfaKey(result.sharedKey);
    } catch { setError(text.failure); }
  }

  async function enableMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setStatus("");
    try {
      const token = await csrfToken();
      const response = await fetch("/api/backend/auth/2fa/enable", { method: "POST", headers: { "content-type": "application/json", "x-csrf-token": token }, body: JSON.stringify({ code: mfaCode }), cache: "no-store" });
      if (!response.ok) throw new Error("mfa_enable_failed");
      const result = await response.json() as { recoveryCodes: string[]; reloginRequired: boolean };
      setRecoveryCodes(result.recoveryCodes);
      setMfaKey("");
      setMfaPassword("");
      setMfaCode("");
      if (result.reloginRequired) setStatus(text.relogin);
    } catch { setError(text.failure); }
  }

  return (
    <main className="account-page container" id="main">
      <section className="account-card" aria-labelledby="profile-title">
        <p className="section-label">{locale === "fa" ? "خواننده" : locale === "tr" ? "Okuyucu" : "Reader"}</p>
        <h1 id="profile-title">{text.title}</h1>
        {loading ? <p role="status">{text.loading}</p> : profile ? <>
          <form className="account-form" onSubmit={updateProfile}>
            <label>{text.display}<input name="displayName" defaultValue={profile.displayName} autoComplete="name" required maxLength={100} /></label>
            <p className="profile-username">{text.username}: <bdi>{profile.userName}</bdi></p>
            <p className="profile-verified" role="status">{profile.emailVerified ? text.verified : text.unverified}</p>
            <button className="account-submit" type="submit">{text.save}</button>
          </form>
          <form className="account-form account-preferences" onSubmit={savePreferences}>
            <h2>{text.notifications}</h2>
            {preferences ? <label className="account-checkbox"><input type="checkbox" checked={preferences.replyNotificationsEnabled} onChange={(event) => setPreferences({ replyNotificationsEnabled: event.target.checked })} />{text.replies}</label> : <p role="status">{text.unavailable}</p>}
            <p className="account-note">{text.newsletterNote}</p>
            <button className="account-submit" type="submit" disabled={!preferences}>{text.savePreferences}</button>
          </form>
          <section className="account-form account-preferences" aria-labelledby="sessions-title">
            <h2 id="sessions-title">{sessionText.title}</h2>
            <button className="account-secondary" type="button" onClick={() => void loadSessions()}>{sessionText.show}</button>
            {sessions?.length === 0 && <p role="status">{sessionText.empty}</p>}
            {sessions?.map((session) => <div key={session.id}>
              <p>{sessionText.created}: <time dateTime={session.createdAt}>{new Date(session.createdAt).toLocaleString(locale)}</time></p>
              <p>{sessionText.expires}: <time dateTime={session.expiresAt}>{new Date(session.expiresAt).toLocaleString(locale)}</time></p>
              {session.current && <p>{sessionText.current}</p>}
              <button className="account-secondary" type="button" onClick={() => void revokeSession(session)}>{sessionText.revoke}</button>
            </div>)}
          </section>
          <section className="account-form account-preferences" aria-labelledby="mfa-title">
            <h2 id="mfa-title">{text.mfa}</h2>
            <form className="account-form" onSubmit={setupMfa}>
              <label>{text.currentPassword}<input type="password" value={mfaPassword} onChange={(event) => setMfaPassword(event.target.value)} autoComplete="current-password" required /></label>
              <button className="account-submit" type="submit">{text.setupMfa}</button>
            </form>
            {mfaKey && <>
              <p className="account-note">{text.authenticator}: <bdi dir="ltr">{mfaKey}</bdi></p>
              <form className="account-form" onSubmit={enableMfa}>
                <label>{text.mfaCode}<input value={mfaCode} onChange={(event) => setMfaCode(event.target.value)} autoComplete="one-time-code" inputMode="numeric" required /></label>
                <button className="account-submit" type="submit">{text.confirmMfa}</button>
              </form>
            </>}
            {recoveryCodes.length > 0 && <div className="account-recovery-codes" role="alert"><h3>{text.recoveryCodes}</h3><ul>{recoveryCodes.map((code) => <li key={code}><code dir="ltr">{code}</code></li>)}</ul></div>}
          </section>
          <button className="account-secondary" type="button" onClick={signOut}>{text.logout}</button>
        </> : <p className="account-message">{error || text.signIn} <Link href={`/${locale}/account/login`}>{locale === "fa" ? "ورود" : locale === "tr" ? "Giriş yap" : "Sign in"}</Link></p>}
        {status && <p className="account-message" role="status">{status}</p>}
        {error && profile && <p className="account-error" role="alert">{error}</p>}
      </section>
    </main>
  );
}
