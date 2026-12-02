"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/locales";

type Mode = "register" | "login" | "forgot" | "reset" | "verify";
type Credentials = Readonly<{ userId?: string; token?: string }>;

const copy = {
  fa: {
    title: { register: "ساخت حساب خواننده", login: "ورود", forgot: "بازیابی رمز عبور", reset: "تنظیم رمز عبور جدید", verify: "تأیید نشانی ایمیل" },
    displayName: "نام نمایشی", username: "نام کاربری", email: "ایمیل", identifier: "نام کاربری یا ایمیل", password: "رمز عبور", newPassword: "رمز عبور جدید", code: "کد تأیید دو مرحله‌ای", recoveryCode: "استفاده از کد بازیابی", submit: "ادامه", busy: "در حال ارسال…", required: "این پیوند ناقص یا منقضی شده است.", accepted: "درخواست پذیرفته شد؛ ارسال ایمیل هنوز پیکربندی نشده و ایمیلی ارسال نشد.", acceptedGeneric: "درخواست پذیرفته شد. اگر حساب واجد شرایط باشد، فرایند ادامه پیدا می‌کند.", verifyDone: "تأیید انجام شد. اکنون می‌توانید وارد شوید.", resetDone: "رمز عبور تغییر کرد. اکنون می‌توانید وارد شوید.", genericError: "درخواست کامل نشد. اطلاعات را بررسی و دوباره تلاش کنید.", serviceError: "سرویس حساب موقتاً در دسترس نیست.", twoFactor: "حساب به تأیید دو مرحله‌ای نیاز دارد.", recoveryLink: "رمز عبور را فراموش کرده‌اید؟", loginLink: "ورود", registerLink: "ساخت حساب", forgotLink: "بازیابی رمز عبور", noEmail: "هیچ پیام تأییدی به شما ارسال نشد.",
  },
  en: {
    title: { register: "Create a reader account", login: "Sign in", forgot: "Recover password", reset: "Set a new password", verify: "Verify email address" },
    displayName: "Display name", username: "Username", email: "Email", identifier: "Username or email", password: "Password", newPassword: "New password", code: "Two-factor code", recoveryCode: "Use a recovery code", submit: "Continue", busy: "Submitting…", required: "This link is incomplete or expired.", accepted: "Request accepted. Email delivery is not configured, so no email was sent.", acceptedGeneric: "Request accepted. If the account is eligible, the account flow will continue.", verifyDone: "Verification succeeded. You can now sign in.", resetDone: "Password updated. You can now sign in.", genericError: "The request could not be completed. Check the details and try again.", serviceError: "The account service is temporarily unavailable.", twoFactor: "This account requires two-factor verification.", recoveryLink: "Forgot your password?", loginLink: "Sign in", registerLink: "Create account", forgotLink: "Recover password", noEmail: "No verification email was sent.",
  },
  tr: {
    title: { register: "Okuyucu hesabı oluştur", login: "Giriş yap", forgot: "Parola kurtarma", reset: "Yeni parola belirle", verify: "E-posta adresini doğrula" },
    displayName: "Görünen ad", username: "Kullanıcı adı", email: "E-posta", identifier: "Kullanıcı adı veya e-posta", password: "Parola", newPassword: "Yeni parola", code: "İki aşamalı doğrulama kodu", recoveryCode: "Kurtarma kodu kullan", submit: "Devam et", busy: "Gönderiliyor…", required: "Bu bağlantı eksik veya süresi dolmuş.", accepted: "İstek alındı. E-posta gönderimi yapılandırılmadığından e-posta gönderilmedi.", acceptedGeneric: "İstek alındı. Hesap uygunsa hesap akışı devam edecektir.", verifyDone: "Doğrulama tamamlandı. Şimdi giriş yapabilirsiniz.", resetDone: "Parola güncellendi. Şimdi giriş yapabilirsiniz.", genericError: "İstek tamamlanamadı. Bilgileri kontrol edip tekrar deneyin.", serviceError: "Hesap hizmeti geçici olarak kullanılamıyor.", twoFactor: "Bu hesap iki aşamalı doğrulama gerektiriyor.", recoveryLink: "Parolanızı mı unuttunuz?", loginLink: "Giriş yap", registerLink: "Hesap oluştur", forgotLink: "Parola kurtarma", noEmail: "Doğrulama e-postası gönderilmedi.",
  },
} as const;

export function AuthForm({ locale, mode, credentials = {}, returnTo }: Readonly<{ locale: Locale; mode: Mode; credentials?: Credentials; returnTo?: string }>) {
  const text = copy[locale];
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [twoFactor, setTwoFactor] = useState(false);
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    const form = new FormData(event.currentTarget);
    let token: string;
    try {
      const csrfResponse = await fetch("/api/backend/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) {
        setError(text.serviceError);
        setBusy(false);
        return;
      }
      ({ token } = await csrfResponse.json() as { token: string });
    } catch {
      setError(text.serviceError);
      setBusy(false);
      return;
    }
    let path: string;
    let payload: Record<string, unknown>;
    if (mode === "register") {
      path = "register";
      payload = { username: form.get("username"), email: form.get("email"), password: form.get("password"), displayName: form.get("displayName") };
    } else if (mode === "login" && twoFactor) {
      path = "login/2fa";
      payload = { code: form.get("code"), recoveryCode: useRecoveryCode };
    } else if (mode === "login") {
      path = "login";
      payload = { identifier: form.get("identifier"), password: form.get("password") };
    } else if (mode === "forgot") {
      path = "password/forgot";
      payload = { email: form.get("email") };
    } else if (mode === "verify") {
      path = "verify-email";
      payload = { userId: credentials.userId, token: credentials.token };
    } else {
      path = "password/reset";
      payload = { userId: credentials.userId, token: credentials.token, newPassword: form.get("newPassword") };
    }
    try {
      const response = await fetch(`/api/backend/auth/${path}`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": token },
        body: JSON.stringify(payload),
        cache: "no-store",
      });
      const result = response.status === 204 ? {} : await response.json().catch(() => ({})) as { delivery?: string; requiresTwoFactor?: boolean };
      if (response.status === 202 && mode === "login" && result.requiresTwoFactor) {
        setTwoFactor(true);
      } else if (response.ok && mode === "login") {
        router.replace(returnTo ?? `/${locale}/account/profile`);
      } else if (response.ok && mode === "register" || response.ok && mode === "forgot") {
        setMessage(result.delivery === "not-configured" ? text.accepted : text.acceptedGeneric);
      } else if (response.ok && mode === "verify") {
        setMessage(text.verifyDone);
      } else if (response.ok && mode === "reset") {
        setMessage(text.resetDone);
      } else {
        setError(response.status === 503 ? text.serviceError : text.genericError);
      }
    } catch {
      setError(text.serviceError);
    } finally {
      setBusy(false);
    }
  }

  const missingCredentials = (mode === "verify" || mode === "reset") && (!credentials.userId || !credentials.token);
  return (
    <main className="account-page container" id="main">
      <section className="account-card" aria-labelledby="account-title">
        <p className="section-label">{locale === "fa" ? "حساب خواننده" : locale === "tr" ? "Okuyucu hesabı" : "Reader account"}</p>
        <h1 id="account-title">{text.title[mode]}</h1>
        {missingCredentials ? <p className="account-message" role="status">{text.required}</p> : (
          <form className="account-form" onSubmit={submit}>
            {mode === "register" && <>
              <label>{text.displayName}<input name="displayName" autoComplete="name" required maxLength={100} /></label>
              <label>{text.username}<input name="username" autoComplete="username" required maxLength={32} /></label>
              <label>{text.email}<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
              <label>{text.password}<input name="password" type="password" autoComplete="new-password" required /></label>
            </>}
            {mode === "login" && !twoFactor && <>
              <label>{text.identifier}<input name="identifier" autoComplete="username" required /></label>
              <label>{text.password}<input name="password" type="password" autoComplete="current-password" required /></label>
            </>}
            {mode === "login" && twoFactor && <>
              <p>{text.twoFactor}</p>
              <label>{text.code}<input name="code" autoComplete="one-time-code" required /></label>
              <label className="account-checkbox"><input type="checkbox" checked={useRecoveryCode} onChange={(event) => setUseRecoveryCode(event.target.checked)} />{text.recoveryCode}</label>
            </>}
            {mode === "forgot" && <label>{text.email}<input name="email" type="email" autoComplete="email" required /></label>}
            {mode === "reset" && <label>{text.newPassword}<input name="newPassword" type="password" autoComplete="new-password" required /></label>}
            {mode !== "verify" && <button className="account-submit" type="submit" disabled={busy}>{busy ? text.busy : text.submit}</button>}
            {mode === "verify" && <button className="account-submit" type="submit" disabled={busy}>{busy ? text.busy : text.submit}</button>}
          </form>
        )}
        {message && <p className="account-message" role="status">{message}</p>}
        {error && <p className="account-error" role="alert">{error}</p>}
        <nav className="account-links" aria-label={locale === "fa" ? "پیوندهای حساب" : locale === "tr" ? "Hesap bağlantıları" : "Account links"}>
          {mode !== "login" && <Link href={`/${locale}/account/login`}>{text.loginLink}</Link>}
          {mode !== "register" && <Link href={`/${locale}/account/register`}>{text.registerLink}</Link>}
          {mode === "login" && <Link href={`/${locale}/account/password/forgot`}>{text.recoveryLink}</Link>}
          {mode !== "forgot" && mode !== "login" && <Link href={`/${locale}/account/password/forgot`}>{text.forgotLink}</Link>}
        </nav>
      </section>
    </main>
  );
}
