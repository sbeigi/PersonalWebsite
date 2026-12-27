"use client";

import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/i18n/locales";
import { articleUiCopy } from "@/i18n/locales";
import type { PublishedArticle } from "@/content/articles-provider";

export function ArticlesListTemplate({
  locale,
  articles,
}: Readonly<{ locale: Locale; articles: readonly PublishedArticle[] }>) {
  const copy = articleUiCopy[locale];
  const [query, setQuery] = useState("");
  const searchLabel = { fa: "جست‌وجوی نوشته‌ها", en: "Search articles", tr: "Yazılarda ara" }[locale];
  const noResults = { fa: "نوشته‌ای برای این جست‌وجو پیدا نشد.", en: "No articles match your search.", tr: "Aramanızla eşleşen yazı bulunamadı." }[locale];
  const normalizedQuery = query.trim().toLocaleLowerCase(locale).replace(/ي/g, "ی").replace(/ك/g, "ک");
  const filtered = articles.filter((article) =>
    `${article.title} ${article.summary} ${article.category ?? ""}`
      .toLocaleLowerCase(locale).replace(/ي/g, "ی").replace(/ك/g, "ک").includes(normalizedQuery),
  );
  const formatter = new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : locale === "tr" ? "tr-TR" : "en", {
    dateStyle: "long",
    timeZone: "UTC",
  });

  return (
    <main className="articles-page container" id="main">
      <header className="articles-page-header">
        <p className="section-label">{copy.title}</p>
        <h1>{copy.title}</h1>
        <p className="articles-lede">{copy.summary}</p>
      </header>
      {articles.length > 0 && <label className="content-search">{searchLabel}<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>}
      {articles.length > 0 ? (
        <section className="articles-list" aria-label={copy.title}>
          {filtered.length === 0 && <p role="status">{noResults}</p>}
          {filtered.map((article) => (
            <article className="article-list-item" key={article.id}>
              <div className="article-list-meta">
                {article.category && <span>{article.category}</span>}
                {Number.isFinite(Date.parse(article.publishedAt)) && <time dateTime={article.publishedAt}>
                  {formatter.format(new Date(article.publishedAt))}
                </time>}
                {article.readingMinutes > 0 && <span>{new Intl.NumberFormat(locale).format(article.readingMinutes)} {copy.readingTime}</span>}
              </div>
              <h2>
                <Link href={`/${locale}/articles/${encodeURIComponent(article.slug)}`}>
                  {article.title}
                </Link>
              </h2>
              <p>{article.summary}</p>
            </article>
          ))}
        </section>
      ) : (
        <section className="articles-empty" role="status" aria-labelledby="articles-empty-title">
          <h2 id="articles-empty-title">{copy.emptyTitle}</h2>
          <p>{copy.emptyDescription}</p>
        </section>
      )}
    </main>
  );
}
