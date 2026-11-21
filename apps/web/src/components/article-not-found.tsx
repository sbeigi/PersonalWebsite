"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { articleUiCopy, isLocale } from "@/i18n/locales";

export function ArticleNotFound() {
  const params = useParams<{ locale?: string }>();
  const value = params.locale ?? "";
  const locale = isLocale(value) ? value : "fa";
  const copy = articleUiCopy[locale];

  return (
    <main className="localized-not-found container" id="main">
      <p className="section-label">404</p>
      <h1>{copy.notFoundTitle}</h1>
      <p>{copy.notFoundDescription}</p>
      <Link className="home-action-secondary" href={`/${locale}/articles`}>
        {copy.backToArticles}
      </Link>
    </main>
  );
}
