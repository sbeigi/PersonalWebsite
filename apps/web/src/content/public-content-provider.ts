import type { AboutData, PublicMetadata, PublicStructured } from "@/content/cms-contract";
import type { Locale, LocalizedText } from "@/i18n/locales";
import { getPublicItem, listPublicItems } from "@/content/api-provider";

export type PublicEntry = Readonly<{
  id: string;
  variantId?: string;
  locale: Locale;
  slug: string;
  title: string;
  summary: string;
  body: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  updatedAt?: string;
  metadata?: PublicMetadata;
  structured?: PublicStructured | null;
}>;

export type AboutPage = Readonly<{
  title: string;
  introduction: string;
  paragraphs: readonly string[];
  about?: AboutData | null;
}>;

export interface PublicContentProvider {
  getPage(locale: Locale, slug: string): Promise<AboutPage | null>;
  getAbout(locale: Locale): Promise<AboutPage | null>;
  list(kind: "projects" | "resources", locale: Locale): Promise<readonly PublicEntry[]>;
  get(kind: "projects" | "resources", locale: Locale, slug: string): Promise<PublicEntry | null>;
}

export const publicContentProvider: PublicContentProvider = {
  async getPage(locale, slug) {
    const item = await getPublicItem("Page", locale, slug);
    if (!item || item.kind.toLowerCase() !== "page") return null;
    return { title: item.title, about: item.structured?.about, introduction: item.summary ?? "", paragraphs: (item.body ?? "").split(/\r?\n\s*\r?\n/).map((value) => value.trim()).filter(Boolean) };
  },
  async getAbout(locale) {
    return this.getPage(locale, "about");
  },
  async list(kind, locale) {
    const apiKind = kind === "projects" ? "Project" : "Resource";
    return (await listPublicItems(apiKind, locale)).map((item) => ({ id: item.id, kind, locale: item.locale, slug: item.slug, title: item.title, summary: item.summary ?? "", body: item.body ?? "", seoTitle: item.seo?.title, seoDescription: item.seo?.description, updatedAt: item.publishedAt ?? undefined }));
  },
  async get(kind, locale, slug) {
    const apiKind = kind === "projects" ? "Project" : "Resource";
    const item = await getPublicItem(apiKind, locale, slug);
    if (!item) return null;
    return { id: item.id, variantId: item.variantId, kind, locale: item.locale, slug: item.slug, title: item.title, summary: item.summary ?? "", body: item.body ?? "", seoTitle: item.seo?.title, seoDescription: item.seo?.description, updatedAt: item.metadata?.updatedAt ?? item.publishedAt ?? undefined, metadata: item.metadata, structured: item.structured };
  },
};

export const publicPageCopy: Record<Locale, {
  about: LocalizedText;
  projects: LocalizedText;
  resources: LocalizedText;
  emptyProjects: LocalizedText;
  emptyResources: LocalizedText;
  aboutUnavailable: LocalizedText;
  notFound: LocalizedText;
  back: LocalizedText;
}> = {
  fa: {
    about: { fa: "درباره", en: "About", tr: "Hakkında" },
    projects: { fa: "پروژه‌ها", en: "Projects", tr: "Projeler" },
    resources: { fa: "منابع", en: "Resources", tr: "Kaynaklar" },
    emptyProjects: { fa: "پروژهٔ منتشرشده‌ای در دسترس نیست.", en: "No published projects are available.", tr: "Yayımlanmış proje bulunmuyor." },
    emptyResources: { fa: "منبع منتشرشده‌ای در دسترس نیست.", en: "No published resources are available.", tr: "Yayımlanmış kaynak bulunmuyor." },
    aboutUnavailable: { fa: "اطلاعات تأییدشده برای نمایش در این زبان هنوز منتشر نشده است.", en: "Approved information is not available in this language yet.", tr: "Bu dilde yayımlanmış onaylı bilgi henüz yok." },
    notFound: { fa: "این صفحه یا محتوای منتشرشده پیدا نشد.", en: "This page or published item could not be found.", tr: "Bu sayfa veya yayımlanmış içerik bulunamadı." },
    back: { fa: "بازگشت به فهرست", en: "Back to list", tr: "Listeye dön" },
  },
  en: {
    about: { fa: "درباره", en: "About", tr: "Hakkında" },
    projects: { fa: "پروژه‌ها", en: "Projects", tr: "Projeler" },
    resources: { fa: "منابع", en: "Resources", tr: "Kaynaklar" },
    emptyProjects: { fa: "پروژهٔ منتشرشده‌ای در دسترس نیست.", en: "No published projects are available.", tr: "Yayımlanmış proje bulunmuyor." },
    emptyResources: { fa: "منبع منتشرشده‌ای در دسترس نیست.", en: "No published resources are available.", tr: "Yayımlanmış kaynak bulunmuyor." },
    aboutUnavailable: { fa: "اطلاعات تأییدشده برای نمایش در این زبان هنوز منتشر نشده است.", en: "Approved information is not available in this language yet.", tr: "Bu dilde yayımlanmış onaylı bilgi henüz yok." },
    notFound: { fa: "این صفحه یا محتوای منتشرشده پیدا نشد.", en: "This page or published item could not be found.", tr: "Bu sayfa veya yayımlanmış içerik bulunamadı." },
    back: { fa: "بازگشت به فهرست", en: "Back to list", tr: "Listeye dön" },
  },
  tr: {
    about: { fa: "درباره", en: "About", tr: "Hakkında" },
    projects: { fa: "پروژه‌ها", en: "Projects", tr: "Projeler" },
    resources: { fa: "منابع", en: "Resources", tr: "Kaynaklar" },
    emptyProjects: { fa: "پروژهٔ منتشرشده‌ای در دسترس نیست.", en: "No published projects are available.", tr: "Yayımlanmış proje bulunmuyor." },
    emptyResources: { fa: "منبع منتشرشده‌ای در دسترس نیست.", en: "No published resources are available.", tr: "Yayımlanmış kaynak bulunmuyor." },
    aboutUnavailable: { fa: "اطلاعات تأییدشده برای نمایش در این زبان هنوز منتشر نشده است.", en: "Approved information is not available in this language yet.", tr: "Bu dilde yayımlanmış onaylı bilgi henüz yok." },
    notFound: { fa: "این صفحه یا محتوای منتشرشده پیدا نشد.", en: "This page or published item could not be found.", tr: "Bu sayfa veya yayımlanmış içerik bulunamadı." },
    back: { fa: "بازگشت به فهرست", en: "Back to list", tr: "Listeye dön" },
  },
};
