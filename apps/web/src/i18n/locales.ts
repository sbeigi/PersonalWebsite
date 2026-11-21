export const locales = ["fa", "en", "tr"] as const;

export type Locale = (typeof locales)[number];
export type Direction = "rtl" | "ltr";
export type LocalizedText = Readonly<Record<Locale, string>>;

export const localeDirection: Record<Locale, Direction> = {
  fa: "rtl",
  en: "ltr",
  tr: "ltr",
};

export const localeNames: Record<Locale, string> = {
  fa: "فارسی",
  en: "English",
  tr: "Türkçe",
};

export const articleUiCopy: Record<Locale, {
  title: string;
  summary: string;
  emptyTitle: string;
  emptyDescription: string;
  notFoundTitle: string;
  notFoundDescription: string;
  backToArticles: string;
  contents: string;
  published: string;
  readingTime: string;
}> = {
  fa: {
    title: "مقاله‌ها",
    summary: "مقاله‌های منتشرشده در این بخش نمایش داده می‌شوند.",
    emptyTitle: "مقالهٔ منتشرشده‌ای در دسترس نیست",
    emptyDescription: "پس از انتشار محتوای تأییدشده، فهرست مقاله‌ها در اینجا نمایش داده می‌شود.",
    notFoundTitle: "مقاله پیدا نشد",
    notFoundDescription: "این مقاله منتشر نشده یا در این زبان در دسترس نیست.",
    backToArticles: "بازگشت به مقاله‌ها",
    contents: "فهرست مقاله",
    published: "انتشار",
    readingTime: "دقیقه مطالعه",
  },
  en: {
    title: "Articles",
    summary: "Published articles appear in this section.",
    emptyTitle: "No published articles are available",
    emptyDescription: "Articles will appear here after reviewed content is published.",
    notFoundTitle: "Article not found",
    notFoundDescription: "This article is unpublished or unavailable in this language.",
    backToArticles: "Back to articles",
    contents: "Article contents",
    published: "Published",
    readingTime: "min read",
  },
  tr: {
    title: "Makaleler",
    summary: "Bu bölümde yayımlanmış makaleler gösterilir.",
    emptyTitle: "Yayımlanmış makale bulunmuyor",
    emptyDescription: "Onaylanmış içerik yayımlandığında makaleler burada gösterilecektir.",
    notFoundTitle: "Makale bulunamadı",
    notFoundDescription: "Bu makale yayımlanmamış veya bu dilde mevcut değil.",
    backToArticles: "Makalelere dön",
    contents: "Makale içeriği",
    published: "Yayımlandı",
    readingTime: "dk okuma",
  },
};

export function isLocale(value: string): value is Locale {
  return locales.some((locale) => locale === value);
}

// Locale-specific shell copy lives here; unpublished content is never used as
// a fallback for another locale.
export const shellCopy: Record<Locale, {
  home: string;
  about: string;
  work: string;
  articles: string;
  resources: string;
  contact: string;
  newsletter: string;
  account: string;
  menu: string;
  openMenu: string;
  closeMenu: string;
  switchTheme: string;
  lightTheme: string;
  darkTheme: string;
  skip: string;
  footer: string;
  preparation: string;
  preparationDescription: string;
}> = {
  fa: {
    home: "خانه",
    about: "درباره",
    work: "کارها",
    articles: "مقاله‌ها",
    resources: "منابع",
    contact: "تماس",
    newsletter: "خبرنامه",
    account: "حساب خواننده",
    menu: "ناوبری اصلی",
    openMenu: "باز کردن فهرست",
    closeMenu: "بستن فهرست",
    switchTheme: "تغییر پوسته",
    lightTheme: "روشن",
    darkTheme: "تیره",
    skip: "رفتن به محتوای اصلی",
    footer: "وب‌سایت شخصی",
    preparation: "وب‌سایت در حال آماده‌سازی است",
    preparationDescription: "محتوای تأییدشده پس از آماده شدن سامانه منتشر خواهد شد.",
  },
  en: {
    home: "Home",
    about: "About",
    work: "Work",
    articles: "Articles",
    resources: "Resources",
    contact: "Contact",
    newsletter: "Newsletter",
    account: "Reader account",
    menu: "Main navigation",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    switchTheme: "Switch theme",
    lightTheme: "Light",
    darkTheme: "Dark",
    skip: "Skip to main content",
    footer: "Personal website",
    preparation: "This website is being prepared",
    preparationDescription: "Approved content will be published when the platform is ready.",
  },
  tr: {
    home: "Ana sayfa",
    about: "Hakkında",
    work: "Çalışmalar",
    articles: "Makaleler",
    resources: "Kaynaklar",
    contact: "İletişim",
    newsletter: "Bülten",
    account: "Okuyucu hesabı",
    menu: "Ana gezinme",
    openMenu: "Menüyü aç",
    closeMenu: "Menüyü kapat",
    switchTheme: "Temayı değiştir",
    lightTheme: "Açık",
    darkTheme: "Koyu",
    skip: "Ana içeriğe geç",
    footer: "Kişisel web sitesi",
    preparation: "Web sitesi hazırlanıyor",
    preparationDescription: "Onaylanmış içerik, platform hazır olduğunda yayımlanacaktır.",
  },
};
