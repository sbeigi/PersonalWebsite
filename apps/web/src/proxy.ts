import { NextResponse, type NextRequest } from "next/server";
import { articleUiCopy, isLocale } from "@/i18n/locales";
import { listPublicItems, getPublicItem } from "@/content/api-provider";
import { publicContentProvider, publicPageCopy } from "@/content/public-content-provider";

const unavailableCopy = {
  fa: { title: "سرویس محتوا موقتاً در دسترس نیست", description: "لطفاً کمی بعد دوباره تلاش کنید." },
  en: { title: "Content is temporarily unavailable", description: "Please try again shortly." },
  tr: { title: "İçerik hizmeti geçici olarak kullanılamıyor", description: "Lütfen kısa süre sonra tekrar deneyin." },
} as const;

function unavailableHtml(locale: "fa" | "en" | "tr") {
  const copy = unavailableCopy[locale];
  const direction = locale === "fa" ? "rtl" : "ltr";
  return `<!doctype html><html lang="${locale}" dir="${direction}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${copy.title}</title><style>body{margin:0;background:#f4f0e9;color:#26251f;font:1rem/1.8 Arial,sans-serif}.page{min-height:100vh;display:grid;place-items:center;padding:2rem;box-sizing:border-box}.card{max-width:42rem;border:1px solid #d7d0c4;background:#faf8f4;padding:clamp(2rem,7vw,5rem)}h1{font:400 clamp(1.8rem,5vw,2.7rem)/1.4 Georgia,serif}p{color:#605d55}</style></head><body><main class="page"><section class="card" role="alert"><h1>${copy.title}</h1><p>${copy.description}</p></section></main></body></html>`;
}

function notFoundHtml(locale: "fa" | "en" | "tr", kind: "articles" | "projects" | "resources") {
  let title: string;
  let description: string;
  let back: string;
  if (kind === "articles") {
    const copy = articleUiCopy[locale];
    title = copy.notFoundTitle;
    description = copy.notFoundDescription;
    back = copy.backToArticles;
  } else {
    const copy = publicPageCopy[locale];
    title = copy.notFound[locale];
    description = copy.notFound[locale];
    back = `${copy[kind][locale]} · ${copy.back[locale]}`;
  }
  const direction = locale === "fa" ? "rtl" : "ltr";
  return `<!doctype html><html lang="${locale}" dir="${direction}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${title}</title><style>body{margin:0;background:#f4f0e9;color:#26251f;font-family:Georgia,'Times New Roman',serif}.page{min-height:100vh;display:grid;place-items:center;padding:2rem;box-sizing:border-box}.card{max-width:42rem;border:1px solid #d7d0c4;background:#faf8f4;padding:clamp(2rem,7vw,5rem);box-shadow:0 20px 60px #26251f0d}.label{letter-spacing:.16em;text-transform:uppercase;color:#827b6d;font:600 .72rem Arial,sans-serif}h1{font-size:clamp(2rem,5vw,3.5rem);font-weight:400;line-height:1.15;margin:1.5rem 0}p{line-height:1.8;color:#605d55}.link{display:inline-block;margin-top:1rem;color:inherit;text-underline-offset:.25em}</style></head><body><main class="page localized-not-found container" id="main"><section class="card" aria-labelledby="not-found-title"><p class="label">404</p><h1 id="not-found-title">${title}</h1><p>${description}</p><a class="link" href="/${locale}/${kind}">${back}</a></section></main></body></html>`;
}

export async function proxy(request: NextRequest) {
  const pageMatch = request.nextUrl.pathname.match(/^\/(fa|en|tr)\/(about|contact)\/?$/);
  const match = request.nextUrl.pathname.match(/^\/(fa|en|tr)\/(articles|projects|resources)(?:\/([^/]+))?\/?$/);
  const localeCode = pageMatch?.[1] ?? match?.[1];
  if (!localeCode || !isLocale(localeCode)) return NextResponse.next();

  try {
    if (pageMatch) {
      await publicContentProvider.getPage(localeCode, pageMatch[2]);
      return NextResponse.next();
    }
    if (!match) return NextResponse.next();
    const [, , kindValue, encodedSlug] = match;
    const kind = kindValue as "articles" | "projects" | "resources";
    if (!encodedSlug) {
      const apiKind = kind === "articles" ? "Article" : kind === "projects" ? "Project" : "Resource";
      await listPublicItems(apiKind, localeCode);
      return NextResponse.next();
    }
    let slug = "";
    try { slug = decodeURIComponent(encodedSlug); } catch { /* Fail closed with 404 below. */ }
    const entry = !slug ? null : kind === "articles"
      ? await getPublicItem("Article", localeCode, slug)
      : await publicContentProvider.get(kind, localeCode, slug);
    if (entry && entry.locale === localeCode && entry.slug === slug) return NextResponse.next();
    return new NextResponse(notFoundHtml(localeCode, kind), {
      status: 404,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "private, no-store, max-age=0",
        "x-robots-tag": "noindex, nofollow",
      },
    });
  } catch {
    return new NextResponse(unavailableHtml(localeCode), {
      status: 503,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store, max-age=0", "retry-after": "30" },
    });
  }
}

export const config = {
  matcher: ["/fa/about", "/en/about", "/tr/about", "/fa/contact", "/en/contact", "/tr/contact", "/fa/articles/:path*", "/en/articles/:path*", "/tr/articles/:path*", "/fa/projects/:path*", "/en/projects/:path*", "/tr/projects/:path*", "/fa/resources/:path*", "/en/resources/:path*", "/tr/resources/:path*"],
};
