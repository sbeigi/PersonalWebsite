import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import { articleUiCopy } from "@/i18n/locales";
import type { ArticleBlock, PublishedArticle } from "@/content/articles-provider";
import { DiscussionPanel } from "@/components/discussion-panel";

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
      return (
        <figure className="article-code-block">
          <figcaption><bdi dir="ltr">{block.language[locale]}</bdi></figcaption>
          <pre dir="ltr" tabIndex={0} aria-label={block.language[locale]}>
            <code>{block.segments.map((segment, index) => (
              <span className={`code-token code-token-${segment.token}`} key={`${index}-${segment.text}`}>
                {segment.text}
              </span>
            ))}</code>
          </pre>
        </figure>
      );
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

  return (
    <main className="article-detail-page container" id="main">
      <nav className="article-breadcrumb" aria-label={copy.backToArticles}>
        <Link href={`/${locale}/articles`}>{copy.backToArticles}</Link>
      </nav>
      <header className="article-detail-header">
        {article.category && <p className="section-label">{article.category}</p>}
        <h1>{article.title}</h1>
        <p className="article-detail-summary">{article.summary}</p>
        <div className="article-detail-meta">
          <span><time dateTime={article.publishedAt}>{formatter.format(new Date(article.publishedAt))}</time></span>
          <span>{new Intl.NumberFormat(locale).format(article.readingMinutes)} {copy.readingTime}</span>
          {article.author && <span>{article.author}</span>}
        </div>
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
      <DiscussionPanel locale={locale} contentId={article.id} />
    </main>
  );
}
