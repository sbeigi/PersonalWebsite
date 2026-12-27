import type { PublicHomeSection } from "@/content/cms-contract";
import type { Locale, LocalizedText } from "@/i18n/locales";
import { getPublicItem, listPublicItems, type ApiPublicItem, ContentServiceUnavailableError } from "@/content/api-provider";

export type HomeLink = Readonly<{
  label: LocalizedText;
  href: string;
}>;

export type HomeCard = Readonly<{
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  href: string;
  category?: LocalizedText;
}>;

export type HomeContent = Readonly<{
  available: boolean;
  sections?: PublicHomeSection[];
  hero: Readonly<{
    eyebrow: LocalizedText;
    title: LocalizedText;
    summary: LocalizedText;
    primaryAction?: HomeLink;
    secondaryAction?: HomeLink;
  }> | null;
  profile: Readonly<{
    title: LocalizedText;
    summary: LocalizedText;
    imageAlt: LocalizedText;
  }> | null;
  featuredProjects: readonly HomeCard[];
  featuredArticles: readonly HomeCard[];
  featuredResources: readonly HomeCard[];
  contactAction: HomeLink | null;
}>;

export type HomeContentProvider = (locale: Locale) => Promise<HomeContent>;

const safeSchemes = new Set(["http:", "https:"]);

function isSafeUrl(href: string): boolean {
  try {
    const url = new URL(href);
    return safeSchemes.has(url.protocol);
  } catch {
    return href.startsWith("/") && !href.startsWith("//") && !href.includes("\\");
  }
}

function localized(locale: Locale, text: string): LocalizedText {
  return { fa: locale === "fa" ? text : "", en: locale === "en" ? text : "", tr: locale === "tr" ? text : "" };
}

function cardFromItem(item: ApiPublicItem, kind: "projects" | "articles" | "resources", locale: Locale): HomeCard {
  const path = kind === "articles" ? "articles" : kind;
  return {
    id: item.id,
    title: localized(locale, item.title),
    summary: localized(locale, item.summary ?? ""),
    href: `/${item.locale}/${path}/${encodeURIComponent(item.slug)}`,
    category: item.category ? localized(locale, item.category) : undefined,
  };
}

async function fetchPageOrNull(kind: "Page", locale: Locale, slug: string): Promise<ApiPublicItem | null> {
  return await getPublicItem(kind, locale, slug);
}

async function fetchListOrNull(kind: "Page" | "Article" | "Project" | "Resource", locale: Locale): Promise<readonly ApiPublicItem[]> {
  return await listPublicItems(kind, locale, true);
}

export const getHomeContent: HomeContentProvider = async (locale) => {
  let available = true;
  let homePage: ApiPublicItem | null = null;
  let aboutPage: ApiPublicItem | null = null;
  let contactPage: ApiPublicItem | null = null;
  let projects: readonly ApiPublicItem[] = [];
  let articles: readonly ApiPublicItem[] = [];
  let resources: readonly ApiPublicItem[] = [];

  try {
    [homePage, aboutPage, contactPage, projects, articles, resources] = await Promise.all([
      fetchPageOrNull("Page", locale, "home"),
      fetchPageOrNull("Page", locale, "about"),
      fetchPageOrNull("Page", locale, "contact"),
      fetchListOrNull("Project", locale),
      fetchListOrNull("Article", locale),
      fetchListOrNull("Resource", locale),
    ]);
  } catch (error) {
    if (error instanceof ContentServiceUnavailableError) {
      available = false;
    } else {
      available = false;
    }
  }

  if (!available) {
    return {
      available: false,
      hero: null,
      profile: null,
      featuredProjects: [],
      featuredArticles: [],
      featuredResources: [],
      contactAction: null,
    };
  }

  const home = homePage?.structured?.home;
  const primaryHref = homePage?.heroPrimaryActionHref ?? "";
  const secondaryHref = homePage?.heroSecondaryActionHref ?? "";
  const hero = homePage ? {
    eyebrow: localized(locale, homePage.summary ?? ""),
    title: localized(locale, homePage.title),
    summary: localized(locale, home?.heroSubtitle ?? homePage.body ?? ""),
    ...(homePage.heroPrimaryActionLabel && isSafeUrl(primaryHref) ? {
      primaryAction: {
        label: localized(locale, homePage.heroPrimaryActionLabel),
        href: primaryHref,
      },
    } : {}),
    ...(homePage.heroSecondaryActionLabel && isSafeUrl(secondaryHref) ? {
      secondaryAction: {
        label: localized(locale, homePage.heroSecondaryActionLabel),
        href: secondaryHref,
      },
    } : {}),
  } : null;

  const profile = aboutPage || home?.profileIntroduction ? {
    title: localized(locale, aboutPage?.title ?? ""),
    summary: localized(locale, home?.profileIntroduction ?? aboutPage?.summary ?? ""),
    imageAlt: localized(locale, aboutPage?.imageAltText ?? aboutPage?.title ?? ""),
  } : null;

  const contactAction = home?.contactLabel && home.contactHref && isSafeUrl(home.contactHref) ? {
    label: localized(locale, home.contactLabel), href: home.contactHref,
  } : !home && contactPage ? {
    label: localized(locale, contactPage.title),
    href: `/${locale}/contact`,
  } : null;

  const featuredProjects = projects.filter((item) => item.isFeatured === true).map((item) => cardFromItem(item, "projects", locale));
  const featuredArticles = articles.filter((item) => item.isFeatured === true).map((item) => cardFromItem(item, "articles", locale));
  const featuredResources = resources.filter((item) => item.isFeatured === true).map((item) => cardFromItem(item, "resources", locale));

  return {
    available: true,
    sections: home?.sections,
    hero,
    profile,
    featuredProjects,
    featuredArticles,
    featuredResources,
    contactAction,
  };
};
