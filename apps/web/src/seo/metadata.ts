import type { Locale } from "@/i18n/locales";

export function publicSiteOrigin(): string | null {
  const configured = process.env.PUBLIC_SITE_URL?.trim();
  if (!configured) return null;
  try {
    const url = new URL(configured);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

export function localizedMetadata(
  locale: Locale,
  path: string,
  title: string,
  description?: string,
  languages?: Partial<Record<Locale, string>>,
) {
  const canonicalPath = `/${locale}${path}`;
  const alternates = languages ? { ...languages } : { fa: `/fa${path}`, en: `/en${path}`, tr: `/tr${path}` };
  const origin = publicSiteOrigin();
  return {
    title,
    ...(origin ? { metadataBase: new URL(origin) } : {}),
    ...(description ? { description } : {}),
    robots: { index: false, follow: false },
    alternates: { canonical: canonicalPath, languages: alternates },
    openGraph: {
      type: "website" as const,
      title,
      ...(description ? { description } : {}),
      url: canonicalPath,
      locale: { fa: "fa_IR", en: "en_US", tr: "tr_TR" }[locale],
      ...(origin ? { images: [{ url: new URL("/assets/hero-glass-1536.webp", origin).toString(), width: 1536, height: 1024 }] } : {}),
    },
  };
}

export function jsonLdScript(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}
