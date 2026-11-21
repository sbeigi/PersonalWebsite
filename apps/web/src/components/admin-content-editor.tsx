"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/locales";

type Kind = "Page" | "Article" | "Project" | "Resource";
type Status = "Draft" | "Review" | "Published" | "Archived";
type Variant = Readonly<{ id: string; kind: Kind; locale: Locale; slug: string; title: string; summary: string | null; status: Status; version: string }>;
type Editor = { id?: string; kind: Kind; locale: Locale; slug: string; status: Status; title: string; summary: string; body: string; seoTitle: string; seoDescription: string; version?: string; translation: boolean };
type Revision = Readonly<{ id: string; version: string; snapshotJson: string; createdAt: string }>;

const copy = {
  fa: { title: "مدیریت محتوا", kind: "نوع محتوا", locale: "زبان", status: "وضعیت", titleField: "عنوان", slug: "شناسهٔ مسیر", summary: "خلاصه", body: "بدنهٔ ساده", seoTitle: "عنوان SEO", seoDescription: "توضیحات SEO", new: "محتوای تازه", save: "ذخیره", makeTranslation: "افزودن ترجمه", publish: "انتشار", unpublish: "لغو انتشار", archive: "بایگانی", restore: "بازیابی", preview: "پیش‌نمایش خصوصی", revisions: "تاریخچه", loading: "در حال بارگذاری…", empty: "محتوایی پیدا نشد.", unavailable: "دریافت محتوا انجام نشد.", saved: "تغییرات ذخیره شد.", previewLabel: "پیش‌نمایش محدود و موقت", revision: "ویرایش", draftOnly: "ابتدا انتشار را لغو کنید تا محتوای منتشرشده قابل ویرایش شود.",
  },
  en: { title: "Content management", kind: "Content type", locale: "Locale", status: "Status", titleField: "Title", slug: "Slug", summary: "Summary", body: "Plain-text body", seoTitle: "SEO title", seoDescription: "SEO description", new: "New content", save: "Save", makeTranslation: "Add translation", publish: "Publish", unpublish: "Unpublish", archive: "Archive", restore: "Restore", preview: "Private preview", revisions: "Revision history", loading: "Loading…", empty: "No content was found.", unavailable: "Content could not be loaded.", saved: "Changes saved.", previewLabel: "Restricted, temporary preview", revision: "Revision", draftOnly: "Unpublish this item before editing its content.",
  },
  tr: { title: "İçerik yönetimi", kind: "İçerik türü", locale: "Dil", status: "Durum", titleField: "Başlık", slug: "URL adı", summary: "Özet", body: "Düz metin gövdesi", seoTitle: "SEO başlığı", seoDescription: "SEO açıklaması", new: "Yeni içerik", save: "Kaydet", makeTranslation: "Çeviri ekle", publish: "Yayımla", unpublish: "Yayından kaldır", archive: "Arşivle", restore: "Geri yükle", preview: "Özel önizleme", revisions: "Sürüm geçmişi", loading: "Yükleniyor…", empty: "İçerik bulunamadı.", unavailable: "İçerik yüklenemedi.", saved: "Değişiklikler kaydedildi.", previewLabel: "Sınırlı ve geçici önizleme", revision: "Sürüm", draftOnly: "Düzenlemek için önce yayından kaldırın.",
  },
} as const;

function emptyEditor(locale: Locale, kind: Kind = "Article"): Editor {
  return { kind, locale, slug: "", status: "Draft", title: "", summary: "", body: "", seoTitle: "", seoDescription: "", translation: false };
}

export function AdminContentEditor({ locale }: Readonly<{ locale: Locale }>) {
  const text = copy[locale];
  const [filterKind, setFilterKind] = useState<Kind>("Article");
  const [filterLocale, setFilterLocale] = useState<Locale>(locale);
  const [items, setItems] = useState<readonly Variant[]>([]);
  const [editor, setEditor] = useState<Editor>(() => emptyEditor(locale));
  const [revisions, setRevisions] = useState<readonly Revision[]>([]);
  const [preview, setPreview] = useState<{ title: string; summary: string; body: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch(`/api/backend/content?kind=${filterKind}&locale=${filterLocale}`, { cache: "no-store" });
      if (!response.ok) throw new Error("list_failed");
      const result = await response.json() as { items: Variant[] };
      setItems(result.items ?? []);
    } catch { setItems([]); setError(text.unavailable); }
    finally { setLoading(false); }
  }, [filterKind, filterLocale, text.unavailable]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadItems(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadItems]);

  async function selectItem(item: Variant) {
    setError(""); setMessage(""); setPreview(null); setRevisions([]);
    try {
      const response = await fetch(`/api/backend/content/${item.id}/${item.locale}`, { cache: "no-store" });
      if (!response.ok) throw new Error("content_read_failed");
      const value = await response.json() as Variant & { body?: string; seoTitle?: string; seoDescription?: string };
      setEditor({ id: item.id, kind: value.kind, locale: value.locale, slug: value.slug, status: value.status, title: value.title, summary: value.summary ?? "", body: value.body ?? "", seoTitle: value.seoTitle ?? "", seoDescription: value.seoDescription ?? "", version: value.version, translation: false });
    } catch { setError(text.unavailable); }
  }

  function newContent() { setEditor(emptyEditor(filterLocale, filterKind)); setPreview(null); setMessage(""); setError(""); setRevisions([]); }

  async function csrf() {
    const response = await fetch("/api/backend/auth/csrf", { cache: "no-store" });
    if (!response.ok) throw new Error("csrf_unavailable");
    return (await response.json() as { token: string }).token;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    try {
      const token = await csrf();
      const payload = { kind: editor.kind, locale: editor.locale, slug: editor.slug, status: editor.status, title: editor.title, summary: editor.summary || null, body: editor.body, seoTitle: editor.seoTitle || null, seoDescription: editor.seoDescription || null };
      const path = editor.translation ? `/api/backend/content/${editor.id}/${editor.locale}` : editor.id ? `/api/backend/content/${editor.id}/${editor.locale}` : "/api/backend/content";
      const method = editor.translation || !editor.id ? "POST" : "PUT";
      const response = await fetch(path, { method, headers: { "content-type": "application/json", "x-csrf-token": token, ...(method === "PUT" && editor.version ? { "if-match": `"${editor.version}"` } : {}) }, body: JSON.stringify(payload), cache: "no-store" });
      if (!response.ok) throw new Error(`save_${response.status}`);
      const result = await response.json().catch(() => ({})) as { id?: string; version?: string };
      setEditor((value) => ({ ...value, id: result.id ?? value.id, version: result.version, translation: false }));
      setMessage(text.saved); await loadItems();
    } catch { setError(text.unavailable); }
  }

  async function transition(action: "publish" | "unpublish" | "archive" | "restore") {
    if (!editor.id || !editor.version) return;
    setError(""); setMessage("");
    try {
      const token = await csrf();
      const response = await fetch(`/api/backend/content/${editor.id}/${editor.locale}/${action}`, { method: "POST", headers: { "x-csrf-token": token, "if-match": `"${editor.version}"` }, cache: "no-store" });
      if (!response.ok) throw new Error("workflow_failed");
      const result = await response.json() as { status: Status; version: string };
      setEditor((value) => ({ ...value, status: result.status, version: result.version }));
      setMessage(text.saved); await loadItems();
    } catch { setError(text.unavailable); }
  }

  async function loadRevisions() {
    if (!editor.id) return;
    try {
      const response = await fetch(`/api/backend/content/${editor.id}/${editor.locale}/revisions`, { cache: "no-store" });
      if (!response.ok) throw new Error("revisions_failed");
      setRevisions(await response.json());
    } catch { setError(text.unavailable); }
  }

  async function createPreview() {
    if (!editor.id) return;
    setError("");
    try {
      const token = await csrf();
      const response = await fetch(`/api/backend/content/${editor.id}/${editor.locale}/preview-token`, { method: "POST", headers: { "x-csrf-token": token }, cache: "no-store" });
      if (!response.ok) throw new Error("preview_token_failed");
      const result = await response.json() as { token: string };
      const previewResponse = await fetch(`/api/backend/preview/${editor.id}/${editor.locale}?token=${encodeURIComponent(result.token)}`, { cache: "no-store" });
      if (!previewResponse.ok) throw new Error("preview_failed");
      const resultPage = await previewResponse.json() as { Title?: string; title?: string; Summary?: string; summary?: string; Body?: string; body?: string };
      setPreview({ title: resultPage.title ?? resultPage.Title ?? "", summary: resultPage.summary ?? resultPage.Summary ?? "", body: resultPage.body ?? resultPage.Body ?? "" });
    } catch { setError(text.unavailable); }
  }

  const readOnly = editor.status === "Published" || editor.status === "Archived";
  return (
    <section className="admin-content-workspace" aria-label={text.title}>
      <header className="admin-toolbar">
        <label>{text.kind}<select value={filterKind} onChange={(event) => setFilterKind(event.target.value as Kind)}><option>Page</option><option>Article</option><option>Project</option><option>Resource</option></select></label>
        <label>{text.locale}<select value={filterLocale} onChange={(event) => setFilterLocale(event.target.value as Locale)}><option value="fa">fa</option><option value="en">en</option><option value="tr">tr</option></select></label>
        <button className="account-secondary" type="button" onClick={newContent}>{text.new}</button>
      </header>
      <div className="admin-content-grid">
        <section className="admin-list" aria-label={text.title}>
          <h2>{text.title}</h2>
          {loading ? <p role="status">{text.loading}</p> : items.length === 0 ? <p>{error || text.empty}</p> : items.map((item) => <button type="button" className="admin-list-item" key={`${item.id}-${item.locale}`} onClick={() => void selectItem(item)}><strong>{item.title}</strong><span>{item.status} · {item.locale} · {item.slug}</span></button>)}
        </section>
        <form className="admin-editor-form" onSubmit={save}>
          <div className="admin-editor-heading"><h2>{editor.title || text.new}</h2>{editor.id && <button type="button" className="admin-text-button" onClick={() => { setEditor((value) => ({ ...value, translation: true, locale: filterLocale, status: "Draft", title: "", slug: "", summary: "", body: "", seoTitle: "", seoDescription: "", version: undefined })); }}>{text.makeTranslation}</button>}</div>
          <div className="admin-editor-controls"><label>{text.kind}<select disabled={Boolean(editor.id)} value={editor.kind} onChange={(event) => setEditor({ ...editor, kind: event.target.value as Kind })}><option>Page</option><option>Article</option><option>Project</option><option>Resource</option></select></label><label>{text.locale}<select disabled={Boolean(editor.id) && !editor.translation} value={editor.locale} onChange={(event) => setEditor({ ...editor, locale: event.target.value as Locale })}><option value="fa">fa</option><option value="en">en</option><option value="tr">tr</option></select></label><label>{text.status}<select disabled={readOnly} value={editor.status} onChange={(event) => setEditor({ ...editor, status: event.target.value as Status })}><option>Draft</option><option>Review</option>{editor.status === "Published" && <option>Published</option>}{editor.status === "Archived" && <option>Archived</option>}</select></label></div>
          <label>{text.titleField}<input required maxLength={240} value={editor.title} onChange={(event) => setEditor({ ...editor, title: event.target.value })} /></label>
          <label>{text.slug}<input required maxLength={180} pattern="[A-Za-z0-9_-]+" value={editor.slug} onChange={(event) => setEditor({ ...editor, slug: event.target.value })} /></label>
          <label>{text.summary}<textarea maxLength={1000} value={editor.summary} onChange={(event) => setEditor({ ...editor, summary: event.target.value })} rows={3} /></label>
          <label>{text.body}<textarea maxLength={100000} value={editor.body} onChange={(event) => setEditor({ ...editor, body: event.target.value })} rows={12} /></label>
          <label>{text.seoTitle}<input maxLength={240} value={editor.seoTitle} onChange={(event) => setEditor({ ...editor, seoTitle: event.target.value })} /></label>
          <label>{text.seoDescription}<textarea maxLength={500} value={editor.seoDescription} onChange={(event) => setEditor({ ...editor, seoDescription: event.target.value })} rows={2} /></label>
          {readOnly && <p className="admin-note">{text.draftOnly}</p>}
          <div className="admin-actions">
            <button className="account-submit" type="submit" disabled={readOnly}>{text.save}</button>
            {editor.id && <><button type="button" className="account-secondary" onClick={() => void createPreview()}>{text.preview}</button><button type="button" className="account-secondary" onClick={() => void loadRevisions()}>{text.revisions}</button></>}
            {editor.id && editor.status === "Review" && <button type="button" className="account-submit" onClick={() => void transition("publish")}>{text.publish}</button>}
            {editor.status === "Published" && <button type="button" className="account-secondary" onClick={() => void transition("unpublish")}>{text.unpublish}</button>}
            {editor.id && editor.status !== "Archived" && <button type="button" className="account-secondary" onClick={() => void transition("archive")}>{text.archive}</button>}
            {editor.id && editor.status === "Archived" && <button type="button" className="account-secondary" onClick={() => void transition("restore")}>{text.restore}</button>}
          </div>
          {message && <p className="account-message" role="status">{message}</p>}{error && <p className="account-error" role="alert">{error}</p>}
          {preview && <section className="admin-private-preview"><h3>{text.previewLabel}</h3><h4>{preview.title}</h4><p>{preview.summary}</p><p className="admin-preview-body">{preview.body}</p></section>}
          {revisions.length > 0 && <section className="admin-revisions"><h3>{text.revisions}</h3>{revisions.map((revision) => <details key={revision.id}><summary>{text.revision} · {new Date(revision.createdAt).toLocaleString(locale)}</summary><pre>{revision.snapshotJson}</pre></details>)}</section>}
        </form>
      </div>
    </section>
  );
}
