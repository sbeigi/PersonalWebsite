"use client";

import Script from "next/script";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/locales";

type Mode = "contact" | "newsletter" | "confirm" | "unsubscribe";
type TurnstileApi = Readonly<{ render: (node: HTMLElement, options: { sitekey: string; callback: (token: string) => void; "expired-callback": () => void; "error-callback": () => void }) => string; reset: (id: string) => void; remove: (id: string) => void }>;
declare global { interface Window { turnstile?: TurnstileApi } }

const copy = {
  fa: { name: "نام", email: "ایمیل", message: "پیام", consent: "مایلم خبرنامه را دریافت کنم. می‌دانم که تأیید جداگانه لازم است و می‌توانم هر زمان لغو اشتراک کنم.", submitContact: "ارسال پیام", submitNewsletter: "درخواست عضویت", confirm: "تأیید عضویت", unsubscribe: "لغو اشتراک", captcha: "بررسی ضدربات را کامل کنید.", captchaUnavailable: "بررسی ضدربات پیکربندی نشده؛ ارسال غیرفعال است.", accepted: "درخواست پذیرفته شد. ارسال ایمیل پیکربندی نشده و ایمیلی ارسال نشد.", acceptedGeneric: "اگر درخواست واجد شرایط باشد، دستور تأیید به نشانی ایمیل ارسال می‌شود.", contactStored: "پیام در صندوق مدیریت ذخیره شد؛ اعلان ایمیلی پیکربندی نشده است.", inboxOnly: "پیام در صندوق مدیریت ذخیره شد. ایمیلی ارسال نشد.", confirmed: "عضویت خبرنامه تأیید شد.", unsubscribed: "اشتراک لغو شد.", invalid: "پیوند نامعتبر یا منقضی شده است.", failure: "درخواست انجام نشد. دوباره تلاش کنید.",
  },
  en: { name: "Name", email: "Email", message: "Message", consent: "I want to receive the newsletter. I understand that confirmation is separate and I can unsubscribe at any time.", submitContact: "Send message", submitNewsletter: "Request subscription", confirm: "Confirm subscription", unsubscribe: "Unsubscribe", captcha: "Complete the anti-bot check.", captchaUnavailable: "Anti-bot verification is not configured; submission is disabled.", accepted: "Request accepted. Email delivery is not configured, so no email was sent.", acceptedGeneric: "If eligible, confirmation instructions will be sent to the supplied email address.", contactStored: "The message was stored for the admin inbox; email notification is not configured.", inboxOnly: "The message was stored in the admin inbox. No email was sent.", confirmed: "The newsletter subscription is confirmed.", unsubscribed: "The subscription was cancelled.", invalid: "This link is invalid or expired.", failure: "The request could not be completed. Please try again.",
  },
  tr: { name: "Ad", email: "E-posta", message: "Mesaj", consent: "Bülteni almak istiyorum. Ayrı bir onay gerektiğini ve istediğim zaman abonelikten çıkabileceğimi biliyorum.", submitContact: "Mesaj gönder", submitNewsletter: "Abonelik isteği gönder", confirm: "Aboneliği onayla", unsubscribe: "Abonelikten çık", captcha: "Bot kontrolünü tamamlayın.", captchaUnavailable: "Bot doğrulaması yapılandırılmadı; gönderim kapalı.", accepted: "İstek alındı. E-posta gönderimi yapılandırılmadığından e-posta gönderilmedi.", acceptedGeneric: "Uygunsa onay talimatları verilen e-posta adresine gönderilecektir.", contactStored: "Mesaj yönetim gelen kutusuna kaydedildi; e-posta bildirimi yapılandırılmadı.", inboxOnly: "Mesaj yönetim gelen kutusuna kaydedildi. E-posta gönderilmedi.", confirmed: "Bülten aboneliği onaylandı.", unsubscribed: "Abonelik iptal edildi.", invalid: "Bu bağlantı geçersiz veya süresi dolmuş.", failure: "İstek tamamlanamadı. Lütfen tekrar deneyin.",
  },
} as const;

export function LifecycleForm({ locale, mode, tokenValue }: Readonly<{ locale: Locale; mode: Mode; tokenValue?: string }>) {
  const text = copy[locale];
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!siteKey || !ready || !widgetRef.current || !window.turnstile || widgetId.current) return;
    widgetId.current = window.turnstile.render(widgetRef.current, { sitekey: siteKey, callback: setCaptchaToken, "expired-callback": () => setCaptchaToken(""), "error-callback": () => setCaptchaToken("") });
    return () => { if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current); widgetId.current = null; };
  }, [ready, siteKey]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setStatus("");
    const form = mode === "contact" || mode === "newsletter" ? new FormData(event.currentTarget) : null;
    try {
      const csrfResponse = await fetch("/api/backend/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("csrf_unavailable");
      const { token } = await csrfResponse.json() as { token: string };
      let path: string;
      let payload: Record<string, unknown>;
      if (mode === "contact" || mode === "newsletter") {
        if (!captchaToken) throw new Error("captcha_required");
        path = mode === "contact" ? "contact" : "newsletter/subscribe";
        payload = mode === "contact"
          ? { name: form!.get("name"), email: form!.get("email"), message: form!.get("message"), captchaToken }
          : { email: form!.get("email"), consent: form!.get("consent") === "on", captchaToken };
      } else {
        if (!tokenValue) throw new Error("token_required");
        path = mode === "confirm" ? "newsletter/confirm" : "newsletter/unsubscribe";
        payload = { token: tokenValue };
      }
      const response = await fetch(`/api/backend/${path}`, { method: "POST", headers: { "content-type": "application/json", "x-csrf-token": token }, body: JSON.stringify(payload), cache: "no-store" });
      const result = response.status === 204 ? {} : await response.json().catch(() => ({})) as { delivery?: string };
      if (!response.ok) throw new Error("submission_failed");
      if (mode === "contact") setStatus(result.delivery === "inbox-only" ? text.inboxOnly : text.contactStored);
      else if (mode === "newsletter") setStatus(result.delivery === "not-configured" ? text.accepted : text.acceptedGeneric);
      else if (mode === "confirm") setStatus(text.confirmed);
      else setStatus(text.unsubscribed);
      setCaptchaToken("");
      if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
    } catch {
      setError(text.failure);
      if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
      setCaptchaToken("");
    } finally { setBusy(false); }
  }

  if ((mode === "confirm" || mode === "unsubscribe") && !tokenValue) return <p className="account-error" role="alert">{text.invalid}</p>;
  if ((mode === "contact" || mode === "newsletter") && !siteKey) return <p className="content-empty-state" role="status">{text.captchaUnavailable}</p>;

  return (
    <form className="lifecycle-form" onSubmit={submit}>
      {mode === "contact" && <>
        <label>{text.name}<input name="name" autoComplete="name" maxLength={100} required /></label>
        <label>{text.email}<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>
        <label>{text.message}<textarea name="message" maxLength={8000} rows={7} required /></label>
      </>}
      {mode === "newsletter" && <>
        <label>{text.email}<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>
        <label className="account-checkbox"><input type="checkbox" name="consent" required />{text.consent}</label>
      </>}
      {(mode === "contact" || mode === "newsletter") && <>
        <p className="discussion-captcha-label">{text.captcha}</p>
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onLoad={() => setReady(true)} onError={() => setError(text.captchaUnavailable)} />
        <div ref={widgetRef} className="turnstile-widget" />
      </>}
      <button className="account-submit" type="submit" disabled={busy || ((mode === "contact" || mode === "newsletter") && !captchaToken)}>{mode === "contact" ? text.submitContact : mode === "newsletter" ? text.submitNewsletter : mode === "confirm" ? text.confirm : text.unsubscribe}</button>
      {status && <p className="account-message" role="status">{status}</p>}{error && <p className="account-error" role="alert">{error}</p>}
    </form>
  );
}
