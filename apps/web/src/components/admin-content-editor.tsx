"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AdminCmsDetails } from "@/components/admin-cms-details";
import { AdminTaxonomy, loadTaxonomy, taxonomyKinds, taxonomyName } from "@/components/admin-taxonomy";
import { cmsError, CmsRequestError, writeCms, type ContentPage } from "@/content/admin-cms-client";
import type { Taxonomy, TaxonomyKind } from "@/content/cms-contract";
import { cmsText } from "@/i18n/cms-copy";
import { locales, type Locale } from "@/i18n/locales";

type Kind = "Page" | "Article" | "Project" | "Resource";
type Status = "Draft" | "Review" | "Published" | "Archived";
type Variant = Readonly<{ id: string; variantId?: string; sharedVersion?: string; kind: Kind; locale: Locale; slug: string; title: string; summary: string | null; status: Status; version: string; imageAltText?: string | null; isFeatured?: boolean; featuredOrder?: number | null; heroPrimaryActionLabel?: string | null; heroPrimaryActionHref?: string | null; heroSecondaryActionLabel?: string | null; heroSecondaryActionHref?: string | null }>;
type Editor = { id?: string; variantId?: string; sharedVersion?: string; kind: Kind; locale: Locale; slug: string; status: Status; title: string; summary: string; body: string; seoTitle: string; seoDescription: string; imageAltText: string; isFeatured: boolean; featuredOrder: number; heroPrimaryActionLabel: string; heroPrimaryActionHref: string; heroSecondaryActionLabel: string; heroSecondaryActionHref: string; version?: string; translation: boolean };
type Revision = Readonly<{ id: string; version: string; snapshotJson: string; createdAt: string }>;

function revisionTitle(value: string) {
  try {
    const snapshot = JSON.parse(value) as { Content?: { Title?: string }; Title?: string };
    return snapshot.Content?.Title ?? snapshot.Title;
  } catch { return undefined; }
}

const copy = {
  fa: { title: "مدیریت محتوا", kind: "نوع محتوا", locale: "زبان", status: "وضعیت", titleField: "عنوان", slug: "شناسهٔ مسیر", summary: "خلاصه", body: "بدنهٔ ساده", seoTitle: "عنوان SEO", seoDescription: "توضیحات SEO", imageAlt: "متن جایگزین تصویر", featured: "نمایش در صفحه اصلی", featuredOrder: "ترتیب نمایش", heroPrimaryLabel: "برچسب دکمهٔ اول Hero", heroPrimaryHref: "مقصد دکمهٔ اول Hero", heroSecondaryLabel: "برچسب دکمهٔ دوم Hero", heroSecondaryHref: "مقصد دکمهٔ دوم Hero", new: "محتوای تازه", save: "ذخیره", makeTranslation: "افزودن ترجمه", publish: "انتشار", unpublish: "لغو انتشار", archive: "بایگانی", restore: "بازیابی", preview: "پیش‌نمایش خصوصی", revisions: "تاریخچه", loading: "در حال بارگذاری…", empty: "محتوایی پیدا نشد.", unavailable: "دریافت محتوا انجام نشد.", saved: "تغییرات ذخیره شد.", previewLabel: "پیش‌نمایش محدود و موقت", revision: "ویرایش", draftOnly: "ابتدا انتشار را لغو کنید تا محتوای منتشرشده قابل ویرایش شود.",
  },
  en: { title: "Content management", kind: "Content type", locale: "Locale", status: "Status", titleField: "Title", slug: "Slug", summary: "Summary", body: "Plain-text body", seoTitle: "SEO title", seoDescription: "SEO description", imageAlt: "Image alternative text", featured: "Featured on homepage", featuredOrder: "Featured order", heroPrimaryLabel: "Primary hero action label", heroPrimaryHref: "Primary hero action URL", heroSecondaryLabel: "Secondary hero action label", heroSecondaryHref: "Secondary hero action URL", new: "New content", save: "Save", makeTranslation: "Add translation", publish: "Publish", unpublish: "Unpublish", archive: "Archive", restore: "Restore", preview: "Private preview", revisions: "Revision history", loading: "Loading…", empty: "No content was found.", unavailable: "Content could not be loaded.", saved: "Changes saved.", previewLabel: "Restricted, temporary preview", revision: "Revision", draftOnly: "Unpublish this item before editing its content.",
  },
  tr: { title: "İçerik yönetimi", kind: "İçerik türü", locale: "Dil", status: "Durum", titleField: "Başlık", slug: "URL adı", summary: "Özet", body: "Düz metin gövdesi", seoTitle: "SEO başlığı", seoDescription: "SEO açıklaması", imageAlt: "Görüntü alternatif metni", featured: "Ana sayfada öne çıkar", featuredOrder: "Öne çıkarma sırası", heroPrimaryLabel: "Birinci Hero eylemi etiketi", heroPrimaryHref: "Birinci Hero eylemi URL'si", heroSecondaryLabel: "İkinci Hero eylemi etiketi", heroSecondaryHref: "İkinci Hero eylemi URL'si", new: "Yeni içerik", save: "Kaydet", makeTranslation: "Çeviri ekle", publish: "Yayımla", unpublish: "Yayından kaldır", archive: "Arşivle", restore: "Geri yükle", preview: "Özel önizleme", revisions: "Sürüm geçmişi", loading: "Yükleniyor…", empty: "İçerik bulunamadı.", unavailable: "İçerik yüklenemedi.", saved: "Değişiklikler kaydedildi.", previewLabel: "Sınırlı ve geçici önizleme", revision: "Sürüm", draftOnly: "Düzenlemek için önce yayından kaldırın.",
  },
} as const;

function emptyEditor(locale: Locale, kind: Kind = "Article"): Editor {
  return { kind, locale, slug: "", status: "Draft", title: "", summary: "", body: "", seoTitle: "", seoDescription: "", imageAltText: "", isFeatured: false, featuredOrder: 0, heroPrimaryActionLabel: "", heroPrimaryActionHref: "", heroSecondaryActionLabel: "", heroSecondaryActionHref: "", translation: false };
}

export function AdminContentEditor({ locale }: Readonly<{ locale: Locale }>) {
  const text = copy[locale];
  const conflictMessage = {
    fa: "این محتوا تغییر کرده است. برای ادامه نسخهٔ تازه را بارگذاری و تغییرات خود را بررسی کنید.",
    en: "This content has changed. Reload the latest version and review your changes.",
    tr: "Bu içerik değişti. Devam etmek için son sürümü yükleyip değişikliklerinizi gözden geçirin.",
  }[locale];
  const [filterKind, setFilterKind] = useState<Kind>("Article");
  const [filterLocale, setFilterLocale] = useState<Locale>(locale);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [filterStatus, setFilterStatus] = useState<Status | "">("");
  const [search, setSearch] = useState("");
  const [featured, setFeatured] = useState(false);
  const [taxonomyFilters, setTaxonomyFilters] = useState<Record<TaxonomyKind, string>>({ categories: "", tags: "", series: "" });
  const [taxonomyLists, setTaxonomyLists] = useState<Record<TaxonomyKind, Taxonomy[]>>({ categories: [], tags: [], series: [] });
  const [taxonomyRefresh, setTaxonomyRefresh] = useState(0);
  const [detailDirty, setDetailDirty] = useState(false);
  const listRequest = useRef(0);
  const detailRequest = useRef(0);
  const [items, setItems] = useState<readonly Variant[]>([]);
  const [editor, setEditor] = useState<Editor>(() => emptyEditor(locale));
  const savedEditor = useRef(JSON.stringify(emptyEditor(locale)));
  const [revisions, setRevisions] = useState<readonly Revision[]>([]);
  const [preview, setPreview] = useState<{ title: string; summary: string; body: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const unsavedWarning = {
    fa: "تغییرات ذخیره نشده‌اند. از آن‌ها صرف‌نظر شود؟",
    en: "There are unsaved changes. Discard them?",
    tr: "Kaydedilmemiş değişiklikler var. İptal edilsin mi?",
  }[locale];

  useEffect(() => {
    if (!detailDirty && JSON.stringify(editor) === savedEditor.current) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [editor, detailDirty]);

  function canLeaveEditor() {
    if (saving) return false;
    return (!detailDirty && JSON.stringify(editor) === savedEditor.current) || window.confirm(unsavedWarning);
  }

  const loadItems = useCallback(async () => {
    const request = ++listRequest.current;
    setLoading(true); setError("");
    try {
      const filters = new URLSearchParams({ kind: filterKind, locale: filterLocale, page: String(page), pageSize: "25" });
      if (filterStatus) filters.set("status", filterStatus);
      if (search.trim()) filters.set("search", search.trim());
      if (featured) filters.set("featured", "true");
      if (taxonomyFilters.categories) filters.set("categoryId", taxonomyFilters.categories);
      if (taxonomyFilters.tags) filters.set("tagId", taxonomyFilters.tags);
      if (taxonomyFilters.series) filters.set("seriesId", taxonomyFilters.series);
      const response = await fetch(`/api/backend/content?${filters}`, { cache: "no-store" });
      if (!response.ok) throw new Error("list_failed");
      const result = await response.json() as ContentPage<Variant>;
      if (!Array.isArray(result.items)) throw new Error("invalid_content_list");
      if (request !== listRequest.current) return;
      setItems(result.items);
      setHasMore(result.hasMore);
    } catch { if (request === listRequest.current) { setItems([]); setError(text.unavailable); } }
    finally { if (request === listRequest.current) setLoading(false); }
  }, [filterKind, filterLocale, filterStatus, search, featured, taxonomyFilters, page, text.unavailable]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadItems(); }, 180);
    return () => window.clearTimeout(timer);
  }, [loadItems]);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all(taxonomyKinds.map(kind => loadTaxonomy(kind, controller.signal))).then(([categories, tags, series]) => {
      if (!controller.signal.aborted) setTaxonomyLists({ categories, tags, series });
    }).catch(() => { if (!controller.signal.aborted) setTaxonomyLists({ categories: [], tags: [], series: [] }); });
    return () => controller.abort();
  }, [taxonomyRefresh]);

  async function selectItem(item: Pick<Variant, "id" | "locale">, force = false) {
    if (!force && !canLeaveEditor()) return;
    const request = ++detailRequest.current;
    setError(""); setMessage(""); setPreview(null); setRevisions([]);
    try {
      const response = await fetch(`/api/backend/content/${item.id}/${item.locale}`, { cache: "no-store" });
      if (!response.ok) throw new Error("content_read_failed");
      const value = await response.json() as Variant & { body?: string; seoTitle?: string; seoDescription?: string };
      if (request !== detailRequest.current) return;
      const nextEditor: Editor = { id: item.id, variantId: value.variantId, sharedVersion: value.sharedVersion, kind: value.kind, locale: value.locale, slug: value.slug, status: value.status, title: value.title, summary: value.summary ?? "", body: value.body ?? "", seoTitle: value.seoTitle ?? "", seoDescription: value.seoDescription ?? "", imageAltText: value.imageAltText ?? "", isFeatured: value.isFeatured === true, featuredOrder: value.featuredOrder ?? 0, heroPrimaryActionLabel: value.heroPrimaryActionLabel ?? "", heroPrimaryActionHref: value.heroPrimaryActionHref ?? "", heroSecondaryActionLabel: value.heroSecondaryActionLabel ?? "", heroSecondaryActionHref: value.heroSecondaryActionHref ?? "", version: value.version, translation: false };
      savedEditor.current = JSON.stringify(nextEditor);
      setEditor(nextEditor);
      setDetailDirty(false);
    } catch { setError(text.unavailable); }
  }

  function newContent() { if (!canLeaveEditor()) return; detailRequest.current++; setDetailDirty(false); const nextEditor = emptyEditor(filterLocale, filterKind); savedEditor.current = JSON.stringify(nextEditor); setEditor(nextEditor); setPreview(null); setMessage(""); setError(""); setRevisions([]); }
  async function csrf() {
    const response = await fetch("/api/backend/auth/csrf", { cache: "no-store" });
    if (!response.ok) throw new Error("csrf_unavailable");
    return (await response.json() as { token: string }).token;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    if (saving || (detailDirty && !window.confirm(unsavedWarning))) return;
    setSaving(true);
    try {
      const token = await csrf();
      const payload = { kind: editor.kind, locale: editor.locale, slug: editor.slug, status: editor.status, title: editor.title, summary: editor.summary || null, body: editor.body, seoTitle: editor.seoTitle || null, seoDescription: editor.seoDescription || null, imageAltText: editor.imageAltText || null, isFeatured: editor.isFeatured, featuredOrder: editor.featuredOrder, heroPrimaryActionLabel: editor.heroPrimaryActionLabel || null, heroPrimaryActionHref: editor.heroPrimaryActionHref || null, heroSecondaryActionLabel: editor.heroSecondaryActionLabel || null, heroSecondaryActionHref: editor.heroSecondaryActionHref || null };
      const path = editor.translation ? `/api/backend/content/${editor.id}/${editor.locale}` : editor.id ? `/api/backend/content/${editor.id}/${editor.locale}` : "/api/backend/content";
      const method = editor.translation || !editor.id ? "POST" : "PUT";
      const response = await fetch(path, { method, headers: { "content-type": "application/json", "x-csrf-token": token, ...(method === "PUT" && editor.version ? { "if-match": `"${editor.version}"` } : {}) }, body: JSON.stringify(payload), cache: "no-store" });
      if (response.status === 428 || (response.status === 409 && (await response.clone().json().catch(() => ({}))).error === "version_conflict")) { setError(conflictMessage); return; }
      if (!response.ok) throw new Error(`save_${response.status}`);
      const result = await response.json().catch(() => ({})) as { id?: string; version?: string };
      const nextEditor = { ...editor, id: result.id ?? editor.id, version: result.version, translation: false };
      savedEditor.current = JSON.stringify(nextEditor);
      setEditor(nextEditor);
      setDetailDirty(false);
      if (nextEditor.id) await selectItem({ id: nextEditor.id, locale: nextEditor.locale }, true);
      setMessage(text.saved); await loadItems();
    } catch { setError(text.unavailable); }
    finally { setSaving(false); }
  }

  async function transition(action: "publish" | "unpublish" | "archive" | "restore") {
    if (!editor.id || !editor.version) return;
    if (!canLeaveEditor() || (action === "publish" && !window.confirm(cmsText(locale, "publishConfirm")))) return;
    setError(""); setMessage(""); setSaving(true);
    try {
      const token = await csrf();
      const response = await fetch(`/api/backend/content/${editor.id}/${editor.locale}/${action}`, { method: "POST", headers: { "x-csrf-token": token, "if-match": `"${editor.version}"` }, cache: "no-store" });
      if (response.status === 428 || (response.status === 409 && (await response.clone().json().catch(() => ({}))).error === "version_conflict")) { setError(conflictMessage); return; }
      if (!response.ok) throw new Error("workflow_failed");
      const result = await response.json() as { status: Status; version: string };
      const saved = JSON.parse(savedEditor.current) as Editor;
      const nextEditor = { ...saved, status: result.status, version: result.version };
      savedEditor.current = JSON.stringify(nextEditor);
      setEditor(nextEditor);
      await selectItem({ id: editor.id, locale: editor.locale }, true);
      setMessage(text.saved); await loadItems();
    } catch { setError(text.unavailable); }
    finally { setSaving(false); }
  }

  async function loadRevisions() {
    if (!editor.id) return;
    try {
      const response = await fetch(`/api/backend/content/${editor.id}/${editor.locale}/revisions`, { cache: "no-store" });
      if (!response.ok) throw new Error("revisions_failed");
      setRevisions(await response.json());
    } catch { setError(text.unavailable); }
  }

  async function restoreRevision(revision: Revision) {
    if (!editor.id || !editor.version || !canLeaveEditor() || !window.confirm(cmsText(locale, "restoreConfirm"))) return;
    setSaving(true); setError(""); setMessage("");
    try {
      await writeCms(`content/${editor.id}/${editor.locale}/revisions/${revision.id}/restore`, "POST", undefined, editor.version, editor.sharedVersion);
      await selectItem({ id: editor.id, locale: editor.locale }, true);
      setMessage(text.saved); await loadItems();
    } catch (error) {
      setError(error instanceof CmsRequestError ? cmsError(locale, error) : text.unavailable);
    } finally { setSaving(false); }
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
        <label>{text.kind}<select value={filterKind} onChange={(event) => { setPage(1); setFilterKind(event.target.value as Kind); }}><option>Page</option><option>Article</option><option>Project</option><option>Resource</option></select></label>
        <label>{text.locale}<select value={filterLocale} onChange={(event) => { setPage(1); setFilterLocale(event.target.value as Locale); }}><option value="fa">fa</option><option value="en">en</option><option value="tr">tr</option></select></label>
        <label>{text.status}<select value={filterStatus} onChange={event => { setPage(1); setFilterStatus(event.target.value as Status | ""); }}>
          <option value="">{cmsText(locale, "all")}</option>
          {(["Draft", "Review", "Published", "Archived"] as const).map(value => <option key={value} value={value}>{cmsText(locale, value)}</option>)}
        </select></label>
        <label>{cmsText(locale, "search")}<input type="search" value={search} maxLength={240} onChange={event => { setPage(1); setSearch(event.target.value); }} /></label>
        {taxonomyKinds.map(kind => <label key={kind}>{cmsText(locale, kind)}
          <select value={taxonomyFilters[kind]} onChange={event => { setPage(1); setTaxonomyFilters({ ...taxonomyFilters, [kind]: event.target.value }); }}>
            <option value="">{cmsText(locale, "all")}</option>
            {taxonomyLists[kind].map(row => <option key={row.id} value={row.id}>{taxonomyName(row, filterLocale)}</option>)}
          </select>
        </label>)}
        <label className="account-checkbox"><input type="checkbox" checked={featured} onChange={event => { setPage(1); setFeatured(event.target.checked); }} />{cmsText(locale, "featured")}</label>
        <button className="account-secondary" type="button" onClick={newContent}>{text.new}</button>
      </header>
      <AdminTaxonomy locale={locale} onChange={() => { setTaxonomyRefresh(value => value + 1); }} />
      <div className="admin-content-grid">
        <section className="admin-list" aria-label={text.title}>
          <h2>{text.title}</h2>
          {loading ? <p role="status">{text.loading}</p> : items.length === 0 ? <p>{error || text.empty}</p> : items.map((item) => <button type="button" className="admin-list-item" key={`${item.id}-${item.locale}`} onClick={() => void selectItem(item)}><strong>{item.title}</strong><span>{item.status} · {item.locale} · {item.slug}</span></button>)}
          <div className="admin-actions">
            <button type="button" className="account-secondary" disabled={loading || page === 1} onClick={() => setPage(value => value - 1)}>{cmsText(locale, "previous")}</button>
            <span>{new Intl.NumberFormat(locale).format(page)}</span>
            <button type="button" className="account-secondary" disabled={loading || !hasMore} onClick={() => setPage(value => value + 1)}>{cmsText(locale, "next")}</button>
          </div>
        </section>
        <div className="cms-panel">
        <form className="admin-editor-form" onSubmit={save}>
          <fieldset disabled={saving} style={{ display: "contents" }}>
          <div className="admin-editor-heading"><h2>{editor.title || text.new}</h2>{editor.id && <button type="button" className="admin-text-button" onClick={() => { if (!canLeaveEditor()) return; setDetailDirty(false); setEditor((value) => ({ ...value, translation: true, locale: locales[(locales.indexOf(value.locale) + 1) % locales.length], status: "Draft", title: "", slug: value.kind === "Page" && ["home", "about"].includes(value.slug) ? value.slug : "", summary: "", body: "", seoTitle: "", seoDescription: "", imageAltText: "", isFeatured: false, featuredOrder: 0, heroPrimaryActionLabel: "", heroPrimaryActionHref: "", heroSecondaryActionLabel: "", heroSecondaryActionHref: "", version: undefined })); }}>{text.makeTranslation}</button>}</div>
          <div className="admin-editor-controls"><label>{text.kind}<select disabled={Boolean(editor.id)} value={editor.kind} onChange={(event) => setEditor({ ...editor, kind: event.target.value as Kind })}><option>Page</option><option>Article</option><option>Project</option><option>Resource</option></select></label><label>{text.locale}<select disabled={Boolean(editor.id) && !editor.translation} value={editor.locale} onChange={(event) => setEditor({ ...editor, locale: event.target.value as Locale })}><option value="fa">fa</option><option value="en">en</option><option value="tr">tr</option></select></label><label>{text.status}<select disabled={readOnly} value={editor.status} onChange={(event) => setEditor({ ...editor, status: event.target.value as Status })}><option value="Draft">{cmsText(locale, "Draft")}</option>{editor.id && !editor.translation && <option value="Review">{cmsText(locale, "Review")}</option>}{editor.status === "Published" && <option value="Published">{cmsText(locale, "Published")}</option>}{editor.status === "Archived" && <option value="Archived">{cmsText(locale, "Archived")}</option>}</select></label></div>
          <label>{text.titleField}<input required maxLength={240} value={editor.title} onChange={(event) => setEditor({ ...editor, title: event.target.value })} /></label>
          <label>{text.slug}<input required maxLength={180} pattern="[A-Za-z0-9_-]+" value={editor.slug} onChange={(event) => setEditor({ ...editor, slug: event.target.value })} /></label>
          <label>{text.summary}<textarea maxLength={1000} value={editor.summary} onChange={(event) => setEditor({ ...editor, summary: event.target.value })} rows={3} /></label>
          <label>{text.body}<textarea maxLength={100000} value={editor.body} onChange={(event) => setEditor({ ...editor, body: event.target.value })} rows={12} aria-describedby={editor.kind === "Article" ? "article-body-help" : undefined} /></label>
          {editor.kind === "Article" && <p id="article-body-help" className="admin-note">{
            { fa: "برای عنوان از ##، برای فهرست از - و برای قطعه‌کد از سه نشانهٔ ` استفاده کنید. بخش‌ها را با یک خط خالی جدا کنید.", en: "Use ## for headings, - for lists, and triple backticks for code. Separate blocks with a blank line.", tr: "Başlık için ##, liste için - ve kod için üç ters tırnak kullanın. Bölümleri boş satırla ayırın." }[locale]
          }</p>}
          <label>{text.seoTitle}<input maxLength={240} value={editor.seoTitle} onChange={(event) => setEditor({ ...editor, seoTitle: event.target.value })} /></label>
          <label>{text.seoDescription}<textarea maxLength={500} value={editor.seoDescription} onChange={(event) => setEditor({ ...editor, seoDescription: event.target.value })} rows={2} /></label>
          <label className="account-checkbox"><input type="checkbox" checked={editor.isFeatured} onChange={(event) => setEditor({ ...editor, isFeatured: event.target.checked })} />{text.featured}</label>
          <label>{text.featuredOrder}<input type="number" min="0" max="999" value={editor.featuredOrder} onChange={(event) => setEditor({ ...editor, featuredOrder: Math.max(0, Math.min(999, Number(event.target.value) || 0)) })} /></label>
          {editor.kind === "Page" && <>
            <label>{text.imageAlt}<input maxLength={500} value={editor.imageAltText} onChange={(event) => setEditor({ ...editor, imageAltText: event.target.value })} /></label>
            <label>{text.heroPrimaryLabel}<input maxLength={240} value={editor.heroPrimaryActionLabel} onChange={(event) => setEditor({ ...editor, heroPrimaryActionLabel: event.target.value })} /></label>
            <label>{text.heroPrimaryHref}<input maxLength={500} value={editor.heroPrimaryActionHref} onChange={(event) => setEditor({ ...editor, heroPrimaryActionHref: event.target.value })} /></label>
            <label>{text.heroSecondaryLabel}<input maxLength={240} value={editor.heroSecondaryActionLabel} onChange={(event) => setEditor({ ...editor, heroSecondaryActionLabel: event.target.value })} /></label>
            <label>{text.heroSecondaryHref}<input maxLength={500} value={editor.heroSecondaryActionHref} onChange={(event) => setEditor({ ...editor, heroSecondaryActionHref: event.target.value })} /></label>
          </>}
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
          {revisions.length > 0 && <section className="admin-revisions"><h3>{text.revisions}</h3>{revisions.map((revision) => <details key={revision.id}><summary>{revisionTitle(revision.snapshotJson) || text.revision} · {new Date(revision.createdAt).toLocaleString(locale)}</summary><button type="button" className="account-secondary" disabled={editor.status === "Published"} onClick={() => void restoreRevision(revision)}>{text.restore}</button></details>)}</section>}
          </fieldset>
        </form>
        {editor.id && editor.version && !editor.translation && <AdminCmsDetails
          key={`${editor.id}:${editor.locale}:${editor.version}:${editor.sharedVersion}`}
          item={{ id: editor.id, version: editor.version, kind: editor.kind, slug: editor.slug, locale: editor.locale, status: editor.status, variantId: editor.variantId }}
          locale={locale} onDirty={setDetailDirty}
          confirmSwitch={() => JSON.stringify(editor) === savedEditor.current || window.confirm(unsavedWarning)}
          onCommit={async () => {
            if (!editor.id) return;
            await selectItem({ id: editor.id, locale: editor.locale }, true);
            setMessage(text.saved); await loadItems();
          }}
        />}
        </div>
      </div>
    </section>
  );
}
