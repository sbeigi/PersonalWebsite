import { AboutDetails, ContentLinks, ContentTaxonomy } from "@/components/public-content-metadata";
import { projectFields, publicMediaUrl } from "@/content/cms-contract";
import { cmsText } from "@/i18n/cms-copy";
import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import type { AboutPage, PublicEntry } from "@/content/public-content-provider";
import { publicPageCopy } from "@/content/public-content-provider";
import { DiscussionPanel } from "@/components/discussion-panel";
import { SearchableEntries } from "@/components/searchable-entries";
import { ResourceDownloads } from "@/components/resource-downloads";
import { ContentShare } from "@/components/content-share";
import { PageViewTracker } from "@/components/page-view-tracker";
import { publicSiteOrigin } from "@/seo/metadata";

export function AboutTemplate({ locale, content }: Readonly<{ locale: Locale; content: AboutPage | null }>) {
  const copy = publicPageCopy[locale];
  return (
    <main className="content-page container" id="main">
      {content && <PageViewTracker kind="Page" locale={locale} slug="about" />}
      <header className="content-page-header"><p className="section-label">{copy.about[locale]}</p><h1>{content?.title ?? copy.about[locale]}</h1></header>
      {content ? <div className="content-page-prose">{content.introduction && <p>{content.introduction}</p>}{content.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div> : <p className="content-empty-state">{copy.aboutUnavailable[locale]}</p>}
      {content?.about && <AboutDetails locale={locale} about={content.about} />}
    </main>
  );
}

export function CollectionTemplate({
  locale,
  kind,
  entries,
}: Readonly<{ locale: Locale; kind: "projects" | "resources"; entries: readonly PublicEntry[] }>) {
  const copy = publicPageCopy[locale];
  const title = copy[kind][locale];
  const empty = copy[kind === "projects" ? "emptyProjects" : "emptyResources"][locale];
  return (
    <main className="content-page container" id="main">
      <header className="content-page-header"><p className="section-label">{title}</p><h1>{title}</h1></header>
      {entries.length ? <SearchableEntries locale={locale} kind={kind} entries={entries} /> : <p className="content-empty-state">{empty}</p>}
    </main>
  );
}

export function PublicEntryTemplate({
  locale,
  kind,
  entry,
}: Readonly<{ locale: Locale; kind: "projects" | "resources"; entry: PublicEntry }>) {
  const title = publicPageCopy[locale][kind][locale];
  const cover = publicMediaUrl(entry.metadata?.cover);
  const download = publicMediaUrl(entry.structured?.download?.download);
  const pageViewKind = kind === "projects" ? "Project" : "Resource";
  const origin = publicSiteOrigin();
  const canonicalUrl = kind === "projects" && origin
    ? new URL(`/${locale}/projects/${encodeURIComponent(entry.slug)}`, origin).toString()
    : null;
  return (
    <main className="content-page container" id="main">
      <PageViewTracker kind={pageViewKind} locale={locale} slug={entry.slug} />
      <nav className="content-breadcrumb" aria-label={title}><Link href={`/${locale}/${kind}`}>{title}</Link></nav>
      <header className="content-page-header"><p className="section-label">{title}</p><h1>{entry.title}</h1><p className="content-page-summary">{entry.summary}</p></header>
      <ContentTaxonomy locale={locale} metadata={entry.metadata} />
      {cover && <picture><img className="cms-cover" src={cover} alt={entry.metadata?.coverAlt ?? ""} /></picture>}
      {entry.body && <div className="content-page-prose">{entry.body.split(/\r?\n\s*\r?\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}
      {kind === "projects" && entry.structured?.project && <div className="content-page-prose">
        {projectFields.map(field => {
          const value = entry.structured?.project?.[field];
          return value && <section key={field}><h2>{cmsText(locale, field)}</h2><p className="admin-preview-body">{value}</p></section>;
        })}
      </div>}
      {kind === "resources" && entry.structured?.resource && <dl className="content-page-prose">
        {entry.structured.resource.format && <><dt>{cmsText(locale, "format")}</dt><dd>{entry.structured.resource.format}</dd></>}
        {entry.structured.resource.attribution && <><dt>{cmsText(locale, "attribution")}</dt><dd>{entry.structured.resource.attribution}</dd></>}
      </dl>}
      <ContentLinks locale={locale} metadata={entry.metadata} />
      {canonicalUrl && <ContentShare locale={locale} canonicalUrl={canonicalUrl} />}
      {kind === "resources" && (entry.structured !== undefined
        ? entry.structured?.download && download && <section className="content-page-prose">
          <h2>{entry.structured.download.title}</h2>
          <p>{cmsText(locale, "version")} {entry.structured.download.versionNumber} ? {entry.structured.download.license} ? <bdi>{entry.structured.download.contentType}</bdi></p>
          <a href={download}>{cmsText(locale, "download")}</a>
        </section>
        : entry.variantId && <ResourceDownloads locale={locale} variantId={entry.variantId} />)}
      {kind === "projects" && <DiscussionPanel locale={locale} contentId={entry.id} />}
    </main>
  );
}
