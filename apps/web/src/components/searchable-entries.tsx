"use client";

import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/i18n/locales";
import type { PublicEntry } from "@/content/public-content-provider";

export function SearchableEntries({ locale, kind, entries }: Readonly<{
  locale: Locale;
  kind: "projects" | "resources";
  entries: readonly PublicEntry[];
}>) {
  const [query, setQuery] = useState("");
  const labels = {
    fa: { projects: "جست‌وجوی پروژه‌ها", resources: "جست‌وجوی منابع", empty: "نتیجه‌ای پیدا نشد." },
    en: { projects: "Search projects", resources: "Search resources", empty: "No matching results." },
    tr: { projects: "Projelerde ara", resources: "Kaynaklarda ara", empty: "Eşleşen sonuç bulunamadı." },
  }[locale];
  const normalize = (value: string) => value.toLocaleLowerCase(locale).replace(/ي/g, "ی").replace(/ك/g, "ک");
  const term = normalize(query.trim());
  const filtered = entries.filter((entry) => normalize(`${entry.title} ${entry.summary}`).includes(term));

  return <>
    <label className="content-search">{labels[kind]}<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
    {filtered.length === 0 ? <p className="content-empty-state" role="status">{labels.empty}</p> : <div className="content-entry-list">
      {filtered.map((entry) => <article className="content-entry" key={entry.id}>
        <h2><Link href={`/${locale}/${kind}/${encodeURIComponent(entry.slug)}`}>{entry.title}</Link></h2>
        <p>{entry.summary}</p>
      </article>)}
    </div>}
  </>;
}
