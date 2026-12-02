"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/locales";

type Media = Readonly<{ id: string; title: string; altText: string | null; originalFilename: string; contentType: string; size: number; license: string; visibility: "Draft" | "Public"; version: string }>;
type ResourceVariant = Readonly<{ variantId: string; title: string; locale: Locale }>;
const copy = {
  fa: { title: "رسانه", loading: "در حال بارگذاری…", empty: "رسانه‌ای پیدا نشد.", unavailable: "عملیات رسانه انجام نشد.", upload: "بارگذاری فایل", file: "فایل", titleField: "عنوان", alt: "متن جایگزین", license: "مجوز", visibility: "نمایانی", draft: "پیش‌نویس", public: "عمومی", submit: "بارگذاری و ثبت", download: "دریافت امن", save: "ذخیرهٔ اطلاعات", archive: "بایگانی", size: "اندازه",
  },
  en: { title: "Media", loading: "Loading…", empty: "No media was found.", unavailable: "The media operation could not be completed.", upload: "Upload a file", file: "File", titleField: "Title", alt: "Alternative text", license: "License", visibility: "Visibility", draft: "Draft", public: "Public", submit: "Upload and save", download: "Secure download", save: "Save details", archive: "Archive", size: "Size",
  },
  tr: { title: "Medya", loading: "Yükleniyor…", empty: "Medya bulunamadı.", unavailable: "Medya işlemi tamamlanamadı.", upload: "Dosya yükle", file: "Dosya", titleField: "Başlık", alt: "Alternatif metin", license: "Lisans", visibility: "Görünürlük", draft: "Taslak", public: "Herkese açık", submit: "Yükle ve kaydet", download: "Güvenli indirme", save: "Bilgileri kaydet", archive: "Arşivle", size: "Boyut",
  },
} as const;

export function AdminMediaManager({ locale }: Readonly<{ locale: Locale }>) {
  const text = copy[locale];
  const [items, setItems] = useState<readonly Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [resources, setResources] = useState<readonly ResourceVariant[]>([]);
  const [resourceError, setResourceError] = useState(false);
  const resourceText = {
    fa: { label: "پیوند به نسخهٔ زبانی منبع (اختیاری)", none: "رسانهٔ مستقل", unavailable: "فهرست منابع در دسترس نیست." },
    en: { label: "Link to a resource translation (optional)", none: "Standalone media", unavailable: "Resource list unavailable." },
    tr: { label: "Kaynak çevirisine bağla (isteğe bağlı)", none: "Bağımsız medya", unavailable: "Kaynak listesi kullanılamıyor." },
  }[locale];

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/backend/admin/media", { cache: "no-store" });
      if (!response.ok) throw new Error("media_list_failed");
      const result = await response.json() as { items: Media[] };
      setItems(result.items ?? []);
    } catch { setItems([]); setError(text.unavailable); }
    finally { setLoading(false); }
  }, [text.unavailable]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/backend/content?kind=Resource", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("resources_unavailable");
        const result = await response.json() as ResourceVariant[];
        if (!Array.isArray(result)) throw new Error("invalid_resources");
        setResources(result);
      })
      .catch(() => { if (!controller.signal.aborted) setResourceError(true); });
    return () => controller.abort();
  }, []);

  async function csrf() {
    const response = await fetch("/api/backend/auth/csrf", { cache: "no-store" });
    if (!response.ok) throw new Error("csrf_unavailable");
    return (await response.json() as { token: string }).token;
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const formElement = event.currentTarget;
    try {
      const form = new FormData(formElement);
      const token = await csrf();
      const response = await fetch("/api/backend/admin/media", { method: "POST", headers: { "x-csrf-token": token }, body: form, cache: "no-store" });
      if (!response.ok) throw new Error("media_upload_failed");
      formElement.reset(); await load();
    } catch { setError(text.unavailable); }
  }

  async function update(item: Media, event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusyId(item.id);
    const form = new FormData(event.currentTarget);
    try {
      const token = await csrf();
      const response = await fetch(`/api/backend/admin/media/${item.id}`, { method: "PUT", headers: { "content-type": "application/json", "x-csrf-token": token, "if-match": `"${item.version}"` }, body: JSON.stringify({ title: form.get("title"), altText: form.get("altText"), license: form.get("license"), visibility: form.get("visibility") }), cache: "no-store" });
      if (!response.ok) throw new Error("media_update_failed");
      await load();
    } catch { setError(text.unavailable); }
    finally { setBusyId(""); }
  }

  async function archive(item: Media) {
    setError(""); setBusyId(item.id);
    try {
      const token = await csrf();
      const response = await fetch(`/api/backend/admin/media/${item.id}/archive`, { method: "POST", headers: { "x-csrf-token": token }, cache: "no-store" });
      if (!response.ok) throw new Error("media_archive_failed");
      await load();
    } catch { setError(text.unavailable); }
    finally { setBusyId(""); }
  }

  return (
    <section className="admin-media-manager">
      <h2>{text.title}</h2>
      <form className="admin-editor-form admin-upload-form" onSubmit={upload}>
        <h3>{text.upload}</h3>
        <label>{text.file}<input name="file" type="file" accept="image/*,application/pdf" required /></label>
        <label>{text.titleField}<input name="title" maxLength={240} required /></label>
        <label>{text.alt}<input name="altText" maxLength={500} /></label>
        <label>{text.license}<input name="license" maxLength={200} required /></label>
        <label>{resourceText.label}<select name="resourceVariantId" disabled={resourceError}><option value="">{resourceText.none}</option>{resources.map((resource) => <option value={resource.variantId} key={resource.variantId}>{resource.title} · {resource.locale}</option>)}</select></label>
        {resourceError && <p role="status">{resourceText.unavailable}</p>}
        <label>{text.visibility}<select name="visibility"><option value="Draft">{text.draft}</option><option value="Public">{text.public}</option></select></label>
        <button className="account-submit" type="submit">{text.submit}</button>
      </form>
      {error && <p className="account-error" role="alert">{error}</p>}
      {loading ? <p role="status">{text.loading}</p> : items.length === 0 ? <p>{error || text.empty}</p> : <div className="admin-media-list">
        {items.map((item) => <article className="admin-media-card" key={item.id}>
          <header><h3>{item.title}</h3><span>{item.visibility}</span></header>
          <p><bdi dir="ltr">{item.originalFilename}</bdi> · {item.contentType} · {text.size}: {Math.ceil(item.size / 1024)} KB</p>
          <a href={`/api/backend/admin/media/${item.id}/download`}>{text.download}</a>
          <form className="admin-editor-form" onSubmit={(event) => void update(item, event)}>
            <label>{text.titleField}<input name="title" defaultValue={item.title} maxLength={240} required /></label>
            <label>{text.alt}<input name="altText" defaultValue={item.altText ?? ""} maxLength={500} /></label>
            <label>{text.license}<input name="license" defaultValue={item.license} maxLength={200} required /></label>
            <label>{text.visibility}<select name="visibility" defaultValue={item.visibility}><option value="Draft">{text.draft}</option><option value="Public">{text.public}</option></select></label>
            <div className="admin-actions"><button className="account-submit" type="submit" disabled={busyId === item.id}>{text.save}</button><button className="account-secondary" type="button" disabled={busyId === item.id} onClick={() => void archive(item)}>{text.archive}</button></div>
          </form>
        </article>)}
      </div>}
    </section>
  );
}
