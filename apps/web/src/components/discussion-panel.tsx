"use client";

import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/locales";

type Comment = Readonly<{ id: string; parentId: string | null; body: string; createdAt: string; author: string }>;
type TurnstileApi = Readonly<{
  render: (container: HTMLElement, options: { sitekey: string; callback: (token: string) => void; "expired-callback": () => void; "error-callback": () => void }) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}>;
declare global { interface Window { turnstile?: TurnstileApi } }

const copy = {
  fa: { title: "گفت‌وگو", loading: "در حال بارگذاری دیدگاه‌ها…", empty: "دیدگاه منتشرشده‌ای وجود ندارد.", unavailable: "دیدگاه‌ها موقتاً در دسترس نیستند.", login: "برای ثبت دیدگاه وارد شوید.", loginLink: "ورود", reply: "پاسخ", cancel: "لغو پاسخ", replyTo: "پاسخ به", write: "دیدگاه شما", submit: "ارسال برای بررسی", pending: "دیدگاه شما برای بررسی ارسال شد و پس از تأیید نمایش داده می‌شود.", captcha: "برای ارسال، بررسی ضدربات را کامل کنید.", captchaUnavailable: "بررسی ضدربات در این محیط پیکربندی نشده است؛ ارسال دیدگاه غیرفعال است.", error: "ارسال دیدگاه انجام نشد. دوباره تلاش کنید.", previous: "قبلی", next: "بعدی", page: "صفحه", invalid: "شناسهٔ محتوا معتبر نیست.",
  },
  en: { title: "Discussion", loading: "Loading comments…", empty: "There are no published comments yet.", unavailable: "Comments are temporarily unavailable.", login: "Sign in to post a comment.", loginLink: "Sign in", reply: "Reply", cancel: "Cancel reply", replyTo: "Replying to", write: "Your comment", submit: "Submit for review", pending: "Your comment was submitted for review and will appear after approval.", captcha: "Complete the anti-bot check before submitting.", captchaUnavailable: "Anti-bot verification is not configured in this environment; posting is disabled.", error: "The comment could not be submitted. Please try again.", previous: "Previous", next: "Next", page: "Page", invalid: "The content identifier is invalid.",
  },
  tr: { title: "Yorumlar", loading: "Yorumlar yükleniyor…", empty: "Henüz yayımlanmış yorum yok.", unavailable: "Yorumlar geçici olarak kullanılamıyor.", login: "Yorum yazmak için giriş yapın.", loginLink: "Giriş yap", reply: "Yanıtla", cancel: "Yanıtı iptal et", replyTo: "Yanıtlanan", write: "Yorumunuz", submit: "İncelemeye gönder", pending: "Yorumunuz incelemeye gönderildi; onaylandıktan sonra görünür.", captcha: "Göndermeden önce bot kontrolünü tamamlayın.", captchaUnavailable: "Bu ortamda bot doğrulaması yapılandırılmadı; yorum gönderimi kapalı.", error: "Yorum gönderilemedi. Lütfen tekrar deneyin.", previous: "Önceki", next: "Sonraki", page: "Sayfa", invalid: "İçerik kimliği geçersiz.",
  },
} as const;

export function DiscussionPanel({ locale, contentId }: Readonly<{ locale: Locale; contentId: string }>) {
  const text = copy[locale];
  const pathname = usePathname();
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [turnstileReady, setTurnstileReady] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [comments, setComments] = useState<readonly Comment[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [parentId, setParentId] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const contentIdIsValid = useMemo(() => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(contentId), [contentId]);

  const loadComments = useCallback(async () => {
    if (!contentIdIsValid) { setAvailable(false); setLoading(false); return; }
    setLoading(true);
    try {
      const response = await fetch(`/api/backend/public/content/${contentId}/${locale}/comments?page=${page}`, { cache: "no-store" });
      if (!response.ok) throw new Error("comments_unavailable");
      const result = await response.json() as { items: Comment[]; hasMore?: boolean };
      setComments(result.items.filter((item) => typeof item.body === "string" && typeof item.author === "string"));
      setHasMore(result.hasMore ?? result.items.filter((item) => item.parentId === null).length >= 25);
      setAvailable(true);
    } catch { setAvailable(false); }
    finally { setLoading(false); }
  }, [contentId, contentIdIsValid, locale, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadComments(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadComments]);

  useEffect(() => {
    fetch("/api/backend/auth/me", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) return;
      const profile = await response.json() as { emailVerified?: boolean };
      setEmailVerified(profile.emailVerified === true);
      setAuthenticated(true);
    }).catch(() => setAuthenticated(false));
  }, []);

  useEffect(() => {
    if (!siteKey || !turnstileReady || !authenticated || !emailVerified || !widgetRef.current || !window.turnstile || widgetId.current) return;
    widgetId.current = window.turnstile.render(widgetRef.current, {
      sitekey: siteKey,
      callback: setCaptchaToken,
      "expired-callback": () => setCaptchaToken(""),
      "error-callback": () => setCaptchaToken(""),
    });
    return () => {
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [authenticated, emailVerified, siteKey, turnstileReady]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setStatus("");
    if (submitting) return;
    if (!captchaToken) { setError(text.captcha); return; }
    setSubmitting(true);
    try {
      const csrfResponse = await fetch("/api/backend/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("csrf_unavailable");
      const { token } = await csrfResponse.json() as { token: string };
      const response = await fetch(`/api/backend/content/${contentId}/${locale}/comments`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ body, parentId, captchaToken }),
        cache: "no-store",
      });
      if (response.status !== 202) throw new Error("comment_rejected");
      setBody(""); setParentId(null); setCaptchaToken(""); setStatus(text.pending);
      if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
      await loadComments();
    } catch {
      setError(text.error);
      setCaptchaToken("");
      if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
    } finally { setSubmitting(false); }
  }

  const roots = comments.filter((comment) => comment.parentId === null);
  const repliesByParent = new Map<string, Comment[]>();
  for (const comment of comments) if (comment.parentId) repliesByParent.set(comment.parentId, [...(repliesByParent.get(comment.parentId) ?? []), comment]);

  return (
    <section className="discussion-panel" aria-labelledby="discussion-title">
      <header className="discussion-header"><h2 id="discussion-title">{text.title}</h2></header>
      {!contentIdIsValid ? <p className="discussion-state" role="alert">{text.invalid}</p> : loading ? <p className="discussion-state" role="status">{text.loading}</p> : !available ? <p className="discussion-state" role="alert">{text.unavailable}</p> : comments.length === 0 ? <p className="discussion-state">{text.empty}</p> : <div className="discussion-list">
        {roots.map((comment) => <article className="discussion-comment" key={comment.id}>
          <header><strong>{comment.author}</strong><time dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleDateString(locale)}</time></header>
          <p>{comment.body}</p>
          {authenticated && emailVerified && <button className="discussion-reply" type="button" onClick={() => setParentId(comment.id)}>{text.reply}</button>}
          {(repliesByParent.get(comment.id) ?? []).map((reply) => <article className="discussion-comment discussion-reply-item" key={reply.id}>
            <header><strong>{reply.author}</strong><time dateTime={reply.createdAt}>{new Date(reply.createdAt).toLocaleDateString(locale)}</time></header><p>{reply.body}</p>
          </article>)}
        </article>)}
      </div>}
      {available && (page > 1 || hasMore) && <nav className="discussion-pagination" aria-label={text.title}>
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))}>{text.previous}</button>
        <span>{text.page} {page}</span>
        <button type="button" disabled={!hasMore || loading} onClick={() => setPage((value) => value + 1)}>{text.next}</button>
      </nav>}
      {authenticated ? !emailVerified ? <p className="discussion-state" role="status">{{ fa: "برای ارسال دیدگاه، ایمیل حساب خود را تأیید کنید.", en: "Verify your email before posting.", tr: "Yorum göndermeden önce e-postanızı doğrulayın." }[locale]}</p> : siteKey ? <form className="discussion-composer" onSubmit={submit}>
        {parentId && <p className="discussion-replying">{text.replyTo}: {comments.find((comment) => comment.id === parentId)?.author} <button type="button" onClick={() => setParentId(null)}>{text.cancel}</button></p>}
        <label>{text.write}<textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={4000} minLength={1} required rows={5} /></label>
        <p className="discussion-captcha-label">{text.captcha}</p>
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onLoad={() => setTurnstileReady(true)} onError={() => setError(text.captchaUnavailable)} />
        <div ref={widgetRef} className="turnstile-widget" />
        <button className="account-submit" type="submit" disabled={submitting || !captchaToken || !body.trim()}>{text.submit}</button>
      </form> : <p className="discussion-state" role="status">{text.captchaUnavailable}</p> : <p className="discussion-state">{text.login} <Link href={`/${locale}/account/login?returnTo=${encodeURIComponent(pathname)}`}>{text.loginLink}</Link></p>}
      {status && <p className="discussion-state" role="status">{status}</p>}
      {error && <p className="account-error" role="alert">{error}</p>}
    </section>
  );
}
