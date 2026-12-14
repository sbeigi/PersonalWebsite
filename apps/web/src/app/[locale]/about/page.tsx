import type { Metadata } from "next";
import { AboutTemplate } from "@/components/public-content-templates";
import { publicContentProvider, publicPageCopy } from "@/content/public-content-provider";
import { isLocale } from "@/i18n/locales";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { jsonLdScript, localizedMetadata, publicSiteOrigin } from "@/seo/metadata";
import { getPublicItem } from "@/content/api-provider";
import { locales } from "@/i18n/locales";

export const instant = false;

function professionalProfileUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;

    const path = url.pathname.replace(/\/$/, "");
    if (["linkedin.com", "www.linkedin.com"].includes(url.hostname) && /^\/in\/[a-z0-9_-]+$/i.test(path)) {
      return `https://www.linkedin.com${path}`;
    }
    if (url.hostname === "github.com" && /^\/[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(path)) {
      return `https://github.com${path}`;
    }
    return null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: value } = await params;
  if (!isLocale(value)) return {};
  await connection();
  const about = await getPublicItem("Page", value, "about");
  if (!about) return { robots: { index: false, follow: false } };
  const variants = await Promise.all(locales.map(async (language) => [language, await getPublicItem("Page", language, "about")] as const));
  const languages = Object.fromEntries(variants.filter(([, item]) => item?.id === about.id).map(([language]) => [language, `/${language}/about`]));
  const title = about.seo?.title ?? about.title ?? publicPageCopy[value].about[value];
  return localizedMetadata(value, "/about", title, about.seo?.description ?? about.summary ?? undefined, languages);
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: value } = await params;
  if (!isLocale(value)) notFound();
  await connection();
  const content = await publicContentProvider.getAbout(value);
  const origin = publicSiteOrigin();
  const sameAs = [...new Set(content?.about?.links.map(({ url }) => professionalProfileUrl(url)).filter((url) => url !== null))];
  const profile = origin && sameAs.length ? {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: new URL(`/${value}/about`, origin).toString(),
    mainEntity: { "@type": "Person", name: "Siavash Mohammadi", sameAs },
  } : null;
  return <>
    {profile && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(profile) }} />}
    <AboutTemplate locale={value} content={content} />
  </>;
}
