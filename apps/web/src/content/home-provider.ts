import type { Locale, LocalizedText } from "@/i18n/locales";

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

// This local provider intentionally has no publishable content yet. It is the
// typed seam for the CMS-backed provider; drafts and missing translations do
// not fall through to sample or other-locale content.
export const getHomeContent: HomeContentProvider = async (locale) => {
  void locale;
  return {
    hero: null,
    profile: null,
    featuredProjects: [],
    featuredArticles: [],
    featuredResources: [],
    contactAction: null,
  };
};
