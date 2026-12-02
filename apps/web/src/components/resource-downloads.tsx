"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/i18n/locales";

type Download = Readonly<{ id: string; title: string; contentType: string; size: number; license: string; versionNumber: number }>;

export function ResourceDownloads({ locale, variantId }: Readonly<{ locale: Locale; variantId: string }>) {
  const text = {
    fa: { title: "دریافت منبع", loading: "در حال بارگذاری فایل‌ها…", empty: "فایل منتشرشده‌ای برای این منبع موجود نیست.", error: "دریافت اطلاعات فایل‌ها ممکن نیست.", version: "نسخه", license: "مجوز", size: "اندازه", download: "دریافت" },
    en: { title: "Resource downloads", loading: "Loading files…", empty: "No published files are available for this resource.", error: "File information is unavailable.", version: "Version", license: "License", size: "Size", download: "Download" },
    tr: { title: "Kaynak dosyaları", loading: "Dosyalar yükleniyor…", empty: "Bu kaynak için yayımlanmış dosya yok.", error: "Dosya bilgileri alınamıyor.", version: "Sürüm", license: "Lisans", size: "Boyut", download: "İndir" },
  }[locale];
  const [downloads, setDownloads] = useState<readonly Download[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/backend/public/resources/${encodeURIComponent(variantId)}/downloads`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("downloads_unavailable");
        const result = await response.json() as { items: Download[] };
        if (!Array.isArray(result.items)) throw new Error("invalid_downloads");
        setDownloads(result.items);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [variantId]);
  return <section className="content-page-prose" aria-labelledby="resource-downloads-title">
    <h2 id="resource-downloads-title">{text.title}</h2>
    {error ? <p role="alert">{text.error}</p> : downloads === null ? <p role="status">{text.loading}</p> : downloads.length === 0 ? <p>{text.empty}</p> : downloads.map((item) =>
      <article className="content-entry" key={item.id}>
        <h3>{item.title}</h3>
        <p>{text.version}: {item.versionNumber} · {text.license}: {item.license} · {text.size}: {new Intl.NumberFormat(locale).format(item.size)} bytes · <bdi>{item.contentType}</bdi></p>
        <a href={`/api/backend/public/resources/${encodeURIComponent(variantId)}/downloads/${encodeURIComponent(item.id)}`}>{text.download}</a>
      </article>,
    )}
  </section>;
}
