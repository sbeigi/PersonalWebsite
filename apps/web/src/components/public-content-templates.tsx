import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import type { AboutPage, PublicEntry } from "@/content/public-content-provider";
import { publicPageCopy } from "@/content/public-content-provider";
import { DiscussionPanel } from "@/components/discussion-panel";
import { SearchableEntries } from "@/components/searchable-entries";
import { ResourceDownloads } from "@/components/resource-downloads";

export function AboutTemplate({ locale, content }: Readonly<{ locale: Locale; content: AboutPage | null }>) {
  const copy = publicPageCopy[locale];
  return (
    <main className="content-page container" id="main">
      <header className="content-page-header"><p className="section-label">{copy.about[locale]}</p><h1>{content?.title ?? copy.about[locale]}</h1></header>
      {content ? <div className="content-page-prose">{content.introduction && <p>{content.introduction}</p>}{content.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div> : <p className="content-empty-state">{copy.aboutUnavailable[locale]}</p>}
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
  return (
    <main className="content-page container" id="main">
      <nav className="content-breadcrumb" aria-label={title}><Link href={`/${locale}/${kind}`}>{title}</Link></nav>
      <header className="content-page-header"><p className="section-label">{title}</p><h1>{entry.title}</h1><p className="content-page-summary">{entry.summary}</p></header>
      {entry.body && <div className="content-page-prose">{entry.body.split(/\r?\n\s*\r?\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}
      {kind === "resources" && entry.variantId && <ResourceDownloads locale={locale} variantId={entry.variantId} />}
      {kind === "projects" && <DiscussionPanel locale={locale} contentId={entry.id} />}
    </main>
  );
}
