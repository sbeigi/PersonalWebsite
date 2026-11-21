"use client";

import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/i18n/locales";

type Contact = Readonly<{ id: string; name: string; email: string; message: string; createdAt: string }>;
type Subscriber = Readonly<{ id: string; email: string; confirmed: boolean; unsubscribed: boolean; consentAt: string | null; createdAt: string }>;
const copy = {
  fa: { title: "صندوق پیام‌ها و خبرنامه", contacts: "پیام‌های تماس", subscribers: "ثبت‌نام خبرنامه", loading: "در حال بارگذاری…", unavailable: "دریافت اطلاعات انجام نشد.", empty: "موردی وجود ندارد.", remove: "حذف پیام", confirmed: "تأیید شده", pending: "در انتظار تأیید", unsubscribed: "لغو اشتراک شده", consent: "زمان رضایت" },
  en: { title: "Contact and newsletter inbox", contacts: "Contact messages", subscribers: "Newsletter subscriptions", loading: "Loading…", unavailable: "Inbox data could not be loaded.", empty: "There are no records.", remove: "Delete message", confirmed: "Confirmed", pending: "Awaiting confirmation", unsubscribed: "Unsubscribed", consent: "Consent time" },
  tr: { title: "İletişim ve bülten kutusu", contacts: "İletişim mesajları", subscribers: "Bülten abonelikleri", loading: "Yükleniyor…", unavailable: "Gelen kutusu verileri yüklenemedi.", empty: "Kayıt bulunmuyor.", remove: "Mesajı sil", confirmed: "Onaylandı", pending: "Onay bekliyor", unsubscribed: "Abonelikten çıktı", consent: "İzin zamanı" },
} as const;

export function AdminLifecycleInbox({ locale }: Readonly<{ locale: Locale }>) {
  const text = copy[locale];
  const [contacts, setContacts] = useState<readonly Contact[]>([]);
  const [subscribers, setSubscribers] = useState<readonly Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [contactResponse, newsletterResponse] = await Promise.all([
        fetch("/api/backend/admin/contact", { cache: "no-store" }),
        fetch("/api/backend/admin/newsletter", { cache: "no-store" }),
      ]);
      if (!contactResponse.ok || !newsletterResponse.ok) throw new Error("inbox_load_failed");
      setContacts(await contactResponse.json());
      setSubscribers(await newsletterResponse.json());
    } catch { setError(text.unavailable); setContacts([]); setSubscribers([]); }
    finally { setLoading(false); }
  }, [text.unavailable]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function remove(contact: Contact) {
    setBusyId(contact.id); setError("");
    try {
      const csrf = await fetch("/api/backend/auth/csrf", { cache: "no-store" });
      if (!csrf.ok) throw new Error("csrf_unavailable");
      const { token } = await csrf.json() as { token: string };
      const response = await fetch(`/api/backend/admin/contact/${contact.id}`, { method: "DELETE", headers: { "x-csrf-token": token }, cache: "no-store" });
      if (!response.ok) throw new Error("contact_delete_failed");
      await load();
    } catch { setError(text.unavailable); }
    finally { setBusyId(""); }
  }

  return (
    <section className="admin-lifecycle-inbox">
      <h2>{text.title}</h2>
      {error && <p className="account-error" role="alert">{error}</p>}
      {loading ? <p role="status">{text.loading}</p> : <div className="admin-inbox-grid">
        <section><h3>{text.contacts}</h3>{contacts.length === 0 ? <p>{text.empty}</p> : <div className="admin-comment-list">{contacts.map((contact) => <article className="admin-comment-card" key={contact.id}><header><strong>{contact.name}</strong><time dateTime={contact.createdAt}>{new Date(contact.createdAt).toLocaleString(locale)}</time></header><p><a href={`mailto:${encodeURIComponent(contact.email)}`}>{contact.email}</a></p><p>{contact.message}</p><button type="button" className="account-secondary" disabled={busyId === contact.id} onClick={() => void remove(contact)}>{text.remove}</button></article>)}</div>}</section>
        <section><h3>{text.subscribers}</h3>{subscribers.length === 0 ? <p>{text.empty}</p> : <div className="admin-comment-list">{subscribers.map((subscriber) => <article className="admin-comment-card" key={subscriber.id}><p><bdi dir="ltr">{subscriber.email}</bdi></p><p>{subscriber.unsubscribed ? text.unsubscribed : subscriber.confirmed ? text.confirmed : text.pending}</p><p>{text.consent}: {subscriber.consentAt ? new Date(subscriber.consentAt).toLocaleString(locale) : "—"}</p></article>)}</div>}</section>
      </div>}
    </section>
  );
}
