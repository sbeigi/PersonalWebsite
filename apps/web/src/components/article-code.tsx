"use client";

import { useState } from "react";
import type { Locale } from "@/i18n/locales";
import type { ArticleInlineToken } from "@/content/articles-provider";

export function ArticleCode({ locale, language, segments }: Readonly<{
  locale: Locale;
  language: string;
  segments: readonly Readonly<{ text: string; token: ArticleInlineToken }>[];
}>) {
  const [message, setMessage] = useState("");
  const labels = {
    fa: { copy: "کپی کد", copied: "کد کپی شد.", failed: "کپی انجام نشد؛ کد را انتخاب کنید." },
    en: { copy: "Copy code", copied: "Code copied.", failed: "Copy failed. Select the code to copy it." },
    tr: { copy: "Kodu kopyala", copied: "Kod kopyalandı.", failed: "Kopyalanamadı. Kodu seçerek kopyalayın." },
  }[locale];
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(segments.map((segment) => segment.text).join(""));
      setMessage(labels.copied);
    } catch { setMessage(labels.failed); }
  }
  return <figure className="article-code-block">
    <figcaption><bdi dir="ltr">{language}</bdi> <button type="button" onClick={() => void copyCode()}>{labels.copy}</button><span role="status">{message}</span></figcaption>
    <pre dir="ltr" tabIndex={0} aria-label={language}><code>{segments.map((segment, index) =>
      <span className={`code-token code-token-${segment.token}`} key={`${index}-${segment.text}`}>{segment.text}</span>,
    )}</code></pre>
  </figure>;
}
