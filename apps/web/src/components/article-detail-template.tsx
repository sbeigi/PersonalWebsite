import { ContentLinks, ContentTaxonomy } from "@/components/public-content-metadata";
import { publicMediaUrl } from "@/content/cms-contract";
import { cmsText } from "@/i18n/cms-copy";
import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import { articleUiCopy } from "@/i18n/locales";
import type { ArticleBlock, PublishedArticle } from "@/content/articles-provider";
import { DiscussionPanel } from "@/components/discussion-panel";
import { ArticleCode } from "@/components/article-code";
import { ContentShare } from "@/components/content-share";
import { PageViewTracker } from "@/components/page-view-tracker";
import { publicSiteOrigin } from "@/seo/metadata";

function ArticleBlockView({ block, locale }: Readonly<{ block: ArticleBlock; locale: Locale }>) {
  switch (block.type) {
    case "paragraph":
      return <p>{block.text[locale]}</p>;
    case "heading": {
      const Heading = block.level === 2 ? "h2" : "h3";
      return <Heading id={block.id}>{block.text[locale]}</Heading>;
    }
    case "quote":
      return <blockquote>
        <p>{block.text[locale]}</p>
        {block.attribution && <cite>{block.attribution[locale]}</cite>}
      </blockquote>;
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return <List>{block.items.map((item, index) => <li key={`${index}-${item[locale]}`}>{item[locale]}</li>)}</List>;
    }
    case "code":
      return <ArticleCode locale={locale} language={block.language[locale]} segments={block.segments} />;
    case "table":
      return (
        <div className="article-table-scroll" role="region" tabIndex={0} aria-label={block.caption[locale]}>
          <table>
            <caption>{block.caption[locale]}</caption>
            <thead><tr>{block.headers.map((header, index) => <th scope="col" key={`${index}-${header[locale]}`}>{header[locale]}</th>)}</tr></thead>
            <tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={`${rowIndex}-${cellIndex}`}>{cell[locale]}</td>)}</tr>)}</tbody>
          </table>
        </div>
      );
  }
}

export function ArticleDetailTemplate({
  locale,
  article,
}: Readonly<{ locale: Locale; article: PublishedArticle }>) {
  const copy = articleUiCopy[locale];
  const headings = article.blocks.filter((block) => block.type === "heading");
  const formatter = new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : locale === "tr" ? "tr-TR" : "en", {
    dateStyle: "long",
    timeZone: "UTC",
  });
  const publishedDate = new Date(article.publishedAt);
  const updatedDate = new Date(article.updatedAt ?? "");
  const cover = publicMediaUrl(article.metadata?.cover);
  const origin = publicSiteOrigin();
  const canonicalUrl = origin ? new URL(`/${locale}/articles/${encodeURIComponent(article.slug)}`, origin).toString() : null;

  return (
    <main className="article-detail-page container" id="main">
      <PageViewTracker kind="Article" locale={locale} slug={article.slug} />
      <nav className="article-breadcrumb" aria-label={copy.backToArticles}>
        <Link href={`/${locale}/articles`}>{copy.backToArticles}</Link>
      </nav>
      <header className="article-detail-header">
        {article.category && <p className="section-label">{article.category}</p>}
        <h1>{article.title}</h1>
        <p className="article-detail-summary">{article.summary}</p>
        <div className="article-detail-meta">
          {Number.isFinite(publishedDate.getTime()) && <span><time dateTime={article.publishedAt}>{formatter.format(publishedDate)}</time></span>}
          {Number.isFinite(updatedDate.getTime()) && article.updatedAt !== article.publishedAt && <span>{cmsText(locale, "updated")} <time dateTime={article.updatedAt}>{formatter.format(updatedDate)}</time></span>}
          <span>{new Intl.NumberFormat(locale).format(article.readingMinutes)} {copy.readingTime}</span>
          {article.author && <span>{article.author}</span>}
        </div>
        <ContentTaxonomy locale={locale} metadata={article.metadata} />
        {cover && <picture><img className="cms-cover" src={cover} alt={article.metadata?.coverAlt ?? article.imageAlt ?? ""} /></picture>}
      </header>

      <div className="article-reading-layout">
        {headings.length > 0 && (
          <>
            <aside className="article-toc-desktop">
              <nav aria-label={copy.contents}>
                <h2>{copy.contents}</h2>
                {headings.map((block) => block.type === "heading" && (
                  <a className={block.level === 3 ? "article-toc-nested" : undefined} href={`#${encodeURIComponent(block.id)}`} key={block.id}>
                    {block.text[locale]}
                  </a>
                ))}
              </nav>
            </aside>
            <details className="article-toc-mobile">
              <summary>{copy.contents}</summary>
              <nav aria-label={copy.contents}>
                {headings.map((block) => block.type === "heading" && (
                  <a className={block.level === 3 ? "article-toc-nested" : undefined} href={`#${encodeURIComponent(block.id)}`} key={block.id}>
                    {block.text[locale]}
                  </a>
                ))}
              </nav>
            </details>
          </>
        )}
        <article className="article-prose">
          {article.blocks.map((block, index) => <ArticleBlockView block={block} locale={locale} key={`${block.type}-${index}`} />)}
        </article>
      </div>
      <ContentLinks locale={locale} metadata={article.metadata} />
      {canonicalUrl && <ContentShare locale={locale} canonicalUrl={canonicalUrl} />}
      <DiscussionPanel locale={locale} contentId={article.id} />
    </main>
  );
}
