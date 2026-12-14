import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import { cmsText } from "@/i18n/cms-copy";
import type { AboutData, PublicMetadata } from "@/content/cms-contract";

const entryPaths = { Article: "articles", Project: "projects", Resource: "resources" } as const;

export function ContentTaxonomy({ locale, metadata }: { locale: Locale; metadata?: PublicMetadata }) {
  if (!metadata) return null;
  const { category, tags, series } = metadata;
  if (!category && !tags.length && !series) return null;
  return <ul className="article-detail-meta">
    {category && <li>{category.name}</li>}
    {series && <li>{series.name} · {cmsText(locale, "order")} {new Intl.NumberFormat(locale).format(series.order)}</li>}
    {tags.map(tag => <li key={tag.id}>{tag.name}</li>)}
  </ul>;
}

export function ContentLinks({ locale, metadata }: { locale: Locale; metadata?: PublicMetadata }) {
  if (!metadata) return null;
  const related = metadata.related.filter(item => item.kind !== "Page" || ["about", "home", "contact"].includes(item.slug));
  return <>
    {Boolean(metadata.references?.length) && <section className="content-page-prose">
      <h2>{cmsText(locale, "references")}</h2><ul>{metadata.references?.map(item => (
        <li key={item.url}><a href={item.url}>{item.title}</a>{item.attribution && <> · {item.attribution}</>}</li>
      ))}</ul>
    </section>}
    {related.length > 0 && <section className="content-page-prose">
      <h2>{cmsText(locale, "related")}</h2><ul>{related.map(item => {
        const slug = encodeURIComponent(item.slug);
        const path = item.kind === "Page" ? (slug === "home" ? "" : `/${slug}`) : `/${entryPaths[item.kind]}/${slug}`;
        return <li key={item.id}><Link href={`/${locale}${path}`}>{item.title}</Link></li>;
      })}</ul>
    </section>}
  </>;
}

export function AboutDetails({ locale, about }: { locale: Locale; about: AboutData }) {
  const format = (date: string) => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(date));
  const dates = (start: string | null, end: string | null) => <>
    {start && <time dateTime={start}>{format(start)}</time>}{start && end && " – "}{end && <time dateTime={end}>{format(end)}</time>}
  </>;
  return <div className="content-page-prose">
    {about.career.length > 0 && <section><h2>{cmsText(locale, "career")}</h2><ol>{about.career.map(item => <li key={item.id}>
      <h3>{item.role} · {item.organization}</h3>{dates(item.startDate, item.endDate)}{item.responsibilities && <p>{item.responsibilities}</p>}
    </li>)}</ol></section>}
    {about.skillGroups.length > 0 && <section><h2>{cmsText(locale, "skillGroups")}</h2>{about.skillGroups.map(group => <section key={group.id}>
      <h3>{group.name}</h3><ul>{group.skills.map(skill => <li key={skill.id}>{skill.name}</li>)}</ul>
    </section>)}</section>}
    {about.credentials.length > 0 && <section><h2>{cmsText(locale, "credentials")}</h2><ol>{about.credentials.map(item => <li key={item.id}>
      <h3>{item.title}</h3><p>{cmsText(locale, item.kind)}{item.organization && <> · {item.organization}</>}</p>
      {dates(item.startDate, item.endDate)}{item.description && <p>{item.description}</p>}
    </li>)}</ol></section>}
    {about.links.length > 0 && <section><h2>{cmsText(locale, "links")}</h2><ul>{about.links.map(link => <li key={link.id}><a href={link.url}>{link.label}</a></li>)}</ul></section>}
  </div>;
}
