"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/locales";

type SummaryItem = Readonly<{
  contentVariantId: string;
  kind: string;
  locale: Locale;
  slug: string;
  title: string;
  observedPageViews: number;
}>;
type Summary = Readonly<{
  from: string;
  to: string;
  metric: string;
  items: readonly SummaryItem[];
}>;
type SeoItem = Readonly<{
  contentItemId: string;
  kind: string;
  locale: Locale;
  slug: string;
  title: string;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
}>;
type SeoInventory = Readonly<{ items: readonly SeoItem[] }>;

const copy = {
  fa: {
    title: "آمار و وضعیت SEO", range: "بازهٔ گزارش", from: "از تاریخ", to: "تا تاریخ", load: "بارگذاری گزارش",
    loading: "در حال دریافت گزارش…", unavailable: "گزارش در دسترس نیست. دوباره تلاش کنید.", denied: "برای دیدن این گزارش، ورود مدیر با MFA لازم است.",
    invalidRange: "بازه باید حداکثر ۹۰ روز باشد و تاریخ آغاز از پایان جلوتر نباشد.",
    viewsTitle: "رویدادهای بازدید ثبت‌شده", metric: "این اعداد رویدادهای بازدید هستند، نه بازدیدکنندهٔ یکتا.",
    content: "محتوا", locale: "زبان", views: "بازدید ثبت‌شده", emptyViews: "در این بازه بازدیدی ثبت نشده است.",
    seoTitle: "وضعیت SEO محتوای منتشرشده", slug: "مسیر", titleField: "عنوان", seoTitleField: "عنوان SEO", seoDescriptionField: "توضیح SEO", missing: "ثبت نشده", emptySeo: "محتوای منتشرشده‌ای برای گزارش وجود ندارد.", retry: "تلاش دوباره",
  },
  en: {
    title: "Analytics and SEO status", range: "Report range", from: "From", to: "To", load: "Load report",
    loading: "Loading report…", unavailable: "The report is unavailable. Try again.", denied: "Admin MFA access is required to view this report.",
    invalidRange: "Choose a range of at most 90 days with a start date no later than the end date.",
    viewsTitle: "Recorded page view events", metric: "These are recorded page view events, not unique visitors.",
    content: "Content", locale: "Locale", views: "Recorded views", emptyViews: "No views were recorded in this range.",
    seoTitle: "Published content SEO status", slug: "Path", titleField: "Title", seoTitleField: "SEO title", seoDescriptionField: "SEO description", missing: "Missing", emptySeo: "There is no published content to report.", retry: "Retry",
  },
  tr: {
    title: "Analiz ve SEO durumu", range: "Rapor aralığı", from: "Başlangıç", to: "Bitiş", load: "Raporu yükle",
    loading: "Rapor yükleniyor…", unavailable: "Rapor alınamadı. Yeniden deneyin.", denied: "Bu rapor için MFA kullanan yönetici erişimi gerekir.",
    invalidRange: "Başlangıç tarihi bitiş tarihinden sonra olamaz ve aralık en fazla 90 gün olmalıdır.",
    viewsTitle: "Kaydedilen sayfa görüntüleme olayları", metric: "Bu sayılar tekil ziyaretçileri değil, kaydedilen görüntüleme olaylarını gösterir.",
    content: "İçerik", locale: "Dil", views: "Kaydedilen görüntüleme", emptyViews: "Bu aralıkta görüntüleme kaydedilmedi.",
    seoTitle: "Yayımlanmış içeriğin SEO durumu", slug: "Yol", titleField: "Başlık", seoTitleField: "SEO başlığı", seoDescriptionField: "SEO açıklaması", missing: "Eksik", emptySeo: "Raporlanacak yayımlanmış içerik bulunmuyor.", retry: "Yeniden dene",
  },
} as const;

function defaultRange() {
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 29);
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}

function validRange(from: string, to: string) {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  return Number.isFinite(start) && Number.isFinite(end) && start <= end && end - start <= 89 * 86_400_000;
}

function contentPath(kind: string, locale: Locale, slug: string) {
  if (kind === "Page") return slug === "home" ? `/${locale}` : `/${locale}/${slug}`;
  const collection = kind === "Article" ? "articles" : kind === "Project" ? "projects" : "resources";
  return `/${locale}/${collection}/${slug}`;
}

export function AdminAnalyticsDashboard({ locale }: Readonly<{ locale: Locale }>) {
  const text = copy[locale];
  const [range, setRange] = useState(defaultRange);
  const [appliedRange, setAppliedRange] = useState(defaultRange);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [seo, setSeo] = useState<readonly SeoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"access" | "unavailable" | "range" | "">("");

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ from: appliedRange.from, to: appliedRange.to });
      const [summaryResponse, seoResponse] = await Promise.all([
        fetch(`/api/backend/admin/analytics/summary?${query}`, { cache: "no-store", signal }),
        fetch("/api/backend/admin/seo", { cache: "no-store", signal }),
      ]);
      const failed = [summaryResponse, seoResponse].find((response) => !response.ok);
      if (failed) {
        if (failed.status === 401 || failed.status === 403) setError("access");
        else if (failed.status === 400) setError("range");
        else setError("unavailable");
        setSummary(null);
        setSeo([]);
        return;
      }
      const [summaryData, seoData] = await Promise.all([
        summaryResponse.json() as Promise<Summary>,
        seoResponse.json() as Promise<SeoInventory>,
      ]);
      if (!Array.isArray(summaryData.items) || !Array.isArray(seoData.items)) throw new Error("invalid_report");
      setSummary(summaryData);
      setSeo(seoData.items);
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "AbortError") return;
      setError("unavailable");
      setSummary(null);
      setSeo([]);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [appliedRange.from, appliedRange.to]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => { void load(controller.signal); }, 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [load]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validRange(range.from, range.to)) { setError("range"); return; }
    setAppliedRange(range);
  }

  return <section className="admin-analytics" aria-busy={loading}>
    <h2>{text.title}</h2>
    <form className="admin-toolbar" onSubmit={submit}>
      <fieldset>
        <legend>{text.range}</legend>
        <label>{text.from}<input type="date" value={range.from} onChange={(event) => setRange((current) => ({ ...current, from: event.target.value }))} required /></label>
        <label>{text.to}<input type="date" value={range.to} onChange={(event) => setRange((current) => ({ ...current, to: event.target.value }))} required /></label>
        <button type="submit" disabled={loading}>{text.load}</button>
      </fieldset>
    </form>
    {error && <p className="account-error" role="alert">{error === "access" ? text.denied : error === "range" ? text.invalidRange : text.unavailable}</p>}
    {loading ? <p role="status">{text.loading}</p> : error ? <button type="button" className="account-secondary" onClick={() => void load()}>{text.retry}</button> : <>
      <section className="admin-summary">
        <h3>{text.viewsTitle}</h3>
        <p>{text.metric}</p>
        {summary?.items.length ? <div className="admin-table-scroll"><table><thead><tr><th>{text.content}</th><th>{text.locale}</th><th>{text.views}</th></tr></thead><tbody>
          {summary.items.map((item) => <tr key={item.contentVariantId}><th scope="row"><span>{item.title}</span><br /><small>{item.kind} · {contentPath(item.kind, item.locale, item.slug)}</small></th><td>{item.locale}</td><td>{new Intl.NumberFormat(locale).format(item.observedPageViews)}</td></tr>)}
        </tbody></table></div> : <p>{text.emptyViews}</p>}
      </section>
      <section className="admin-summary">
        <h3>{text.seoTitle}</h3>
        {seo.length ? <div className="admin-table-scroll"><table><thead><tr><th>{text.content}</th><th>{text.locale}</th><th>{text.seoTitleField}</th><th>{text.seoDescriptionField}</th></tr></thead><tbody>
          {seo.map((item) => <tr key={`${item.contentItemId}:${item.locale}:${item.slug}`}><th scope="row"><span>{item.title}</span><br /><small>{item.kind} · {contentPath(item.kind, item.locale, item.slug)}</small></th><td>{item.locale}</td><td>{item.seoTitle?.trim() || <span>{text.missing}</span>}</td><td>{item.seoDescription?.trim() || <span>{text.missing}</span>}</td></tr>)}
        </tbody></table></div> : <p>{text.emptySeo}</p>}
      </section>
    </>}
  </section>;
}
