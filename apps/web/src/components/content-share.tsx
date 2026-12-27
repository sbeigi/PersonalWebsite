"use client";

import { useState } from "react";
import type { Locale } from "@/i18n/locales";

const copy = {
  fa: { title: "اشتراک‌گذاری", linkedin: "اشتراک در LinkedIn", copy: "کپی پیوند", copied: "پیوند کپی شد.", failed: "کپی پیوند در این مرورگر در دسترس نیست." },
  en: { title: "Share this page", linkedin: "Share on LinkedIn", copy: "Copy link", copied: "Link copied.", failed: "Copying is unavailable in this browser." },
  tr: { title: "Bu sayfayı paylaş", linkedin: "LinkedIn'de paylaş", copy: "Bağlantıyı kopyala", copied: "Bağlantı kopyalandı.", failed: "Bağlantı kopyalama bu tarayıcıda kullanılamıyor." },
} as const;

export function ContentShare({ locale, canonicalUrl }: Readonly<{ locale: Locale; canonicalUrl: string }>) {
  const [message, setMessage] = useState("");
  const text = copy[locale];

  async function copyLink() {
    setMessage("");
    try {
      await navigator.clipboard.writeText(canonicalUrl);
      setMessage(text.copied);
    } catch {
      setMessage(text.failed);
    }
  }

  return <section className="content-share" aria-label={text.title}>
    <h2>{text.title}</h2>
    <div className="content-share-actions">
      <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonicalUrl)}`} target="_blank" rel="noopener noreferrer">{text.linkedin}</a>
      <button type="button" onClick={() => void copyLink()}>{text.copy}</button>
    </div>
    <p role="status" aria-live="polite">{message}</p>
  </section>;
}
