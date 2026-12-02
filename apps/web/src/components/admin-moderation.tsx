"use client";

import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/i18n/locales";

type Comment = Readonly<{ id: string; contentItemId: string; locale: Locale; parentId: string | null; body: string; status: string; moderationReason: string | null; createdAt: string; author: Readonly<{ id: string; userName: string; displayName: string }> }>;
type Status = "Pending" | "Approved" | "Rejected";
const copy = {
  fa: { title: "مدیریت دیدگاه‌ها", status: "وضعیت", pending: "در انتظار", approved: "تأییدشده", rejected: "ردشده", loading: "در حال بارگذاری…", empty: "دیدگاهی پیدا نشد.", unavailable: "دریافت یا ثبت تصمیم انجام نشد.", approve: "تأیید انتشار", reject: "رد", reason: "دلیل (اختیاری)", target: "شناسهٔ محتوا", user: "خواننده", saved: "تصمیم ثبت شد.",
  },
  en: { title: "Comment moderation", status: "Status", pending: "Pending", approved: "Approved", rejected: "Rejected", loading: "Loading…", empty: "No comments were found.", unavailable: "The list or moderation action could not be completed.", approve: "Approve publication", reject: "Reject", reason: "Reason (optional)", target: "Content ID", user: "Reader", saved: "Moderation decision saved.",
  },
  tr: { title: "Yorum denetimi", status: "Durum", pending: "Bekliyor", approved: "Onaylandı", rejected: "Reddedildi", loading: "Yükleniyor…", empty: "Yorum bulunamadı.", unavailable: "Liste veya denetim işlemi tamamlanamadı.", approve: "Yayını onayla", reject: "Reddet", reason: "Neden (isteğe bağlı)", target: "İçerik kimliği", user: "Okuyucu", saved: "Denetim kararı kaydedildi.",
  },
} as const;
const statuses: readonly Status[] = ["Pending", "Approved", "Rejected"];

export function AdminModeration({ locale }: Readonly<{ locale: Locale }>) {
  const text = copy[locale];
  const [status, setStatus] = useState<Status>("Pending");
  const [comments, setComments] = useState<readonly Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const extra = {
    fa: { select: "انتخاب دیدگاه", selectPage: "انتخاب ۲۵ دیدگاه اول صفحه", approve: "تأیید انتخاب‌شده‌ها", reject: "رد انتخاب‌شده‌ها", previous: "صفحهٔ قبل", next: "صفحهٔ بعد", page: "صفحه" },
    en: { select: "Select comment", selectPage: "Select first 25 comments", approve: "Approve selected", reject: "Reject selected", previous: "Previous page", next: "Next page", page: "Page" },
    tr: { select: "Yorumu seç", selectPage: "İlk 25 yorumu seç", approve: "Seçilenleri onayla", reject: "Seçilenleri reddet", previous: "Önceki sayfa", next: "Sonraki sayfa", page: "Sayfa" },
  }[locale];

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch(`/api/backend/admin/comments?status=${status}&page=${page}`, { cache: "no-store" });
      if (!response.ok) throw new Error("moderation_list_failed");
      const result = await response.json() as { items: Comment[] };
      setComments(result.items ?? []);
      setSelected([]);
    } catch { setComments([]); setError(text.unavailable); }
    finally { setLoading(false); }
  }, [status, page, text.unavailable]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function moderate(comment: Comment, decision: "Approved" | "Rejected") {
    setBusyId(comment.id); setError(""); setMessage("");
    try {
      const csrfResponse = await fetch("/api/backend/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("csrf_unavailable");
      const { token } = await csrfResponse.json() as { token: string };
      const response = await fetch(`/api/backend/admin/comments/${comment.id}/moderate`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ status: decision, reason: reasons[comment.id] || null }),
        cache: "no-store",
      });
      if (!response.ok) throw new Error("moderation_failed");
      setMessage(text.saved); await load();
    } catch { setError(text.unavailable); }
    finally { setBusyId(""); }
  }

  async function moderateSelected(decision: "Approved" | "Rejected") {
    if (selected.length === 0 || selected.length > 25 || bulkBusy) return;
    setBulkBusy(true); setError(""); setMessage("");
    try {
      const csrfResponse = await fetch("/api/backend/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("csrf_unavailable");
      const { token } = await csrfResponse.json() as { token: string };
      const response = await fetch("/api/backend/admin/comments/moderate-bulk", {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ commentIds: selected, status: decision, reason: null }),
        cache: "no-store",
      });
      if (!response.ok) throw new Error("moderation_failed");
      setMessage(text.saved); await load();
    } catch { setError(text.unavailable); }
    finally { setBulkBusy(false); }
  }

  return (
    <section className="admin-moderation">
      <header className="admin-toolbar"><h2>{text.title}</h2><label>{text.status}<select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value as Status); }}>{statuses.map((value) => <option value={value} key={value}>{text[value.toLowerCase() as keyof typeof text]}</option>)}</select></label></header>
      {message && <p className="account-message" role="status">{message}</p>}{error && <p className="account-error" role="alert">{error}</p>}
      {status === "Pending" && comments.length > 0 && <div className="admin-actions">
        <button type="button" className="account-secondary" disabled={bulkBusy} onClick={() => setSelected(comments.slice(0, 25).map((comment) => comment.id))}>{extra.selectPage}</button>
        <button type="button" className="account-submit" disabled={bulkBusy || selected.length === 0} onClick={() => void moderateSelected("Approved")}>{extra.approve} ({selected.length})</button>
        <button type="button" className="account-secondary" disabled={bulkBusy || selected.length === 0} onClick={() => void moderateSelected("Rejected")}>{extra.reject} ({selected.length})</button>
      </div>}
      {loading ? <p role="status">{text.loading}</p> : comments.length === 0 ? <p>{error || text.empty}</p> : <div className="admin-comment-list">{comments.map((comment) => <article className="admin-comment-card" key={comment.id}>
        {status === "Pending" && <label className="account-checkbox"><input type="checkbox" checked={selected.includes(comment.id)} disabled={bulkBusy || (selected.length >= 25 && !selected.includes(comment.id))} onChange={(event) => setSelected((items) => event.target.checked ? [...items, comment.id] : items.filter((id) => id !== comment.id))} />{extra.select}</label>}
        <header><strong>{comment.author.displayName}</strong><span><bdi>{comment.author.userName}</bdi> · {comment.locale} · {new Date(comment.createdAt).toLocaleString(locale)}</span></header>
        <p>{comment.body}</p>
        <p className="admin-comment-target">{text.target}: <code dir="ltr">{comment.contentItemId}</code>{comment.parentId && <> · Reply <code dir="ltr">{comment.parentId}</code></>}</p>
        {comment.moderationReason && <p>{text.reason}: {comment.moderationReason}</p>}
        {comment.status === "Pending" && <><label className="admin-reason-label">{text.reason}<input maxLength={500} value={reasons[comment.id] ?? ""} onChange={(event) => setReasons((items) => ({ ...items, [comment.id]: event.target.value }))} /></label><div className="admin-actions"><button type="button" className="account-submit" disabled={busyId === comment.id} onClick={() => void moderate(comment, "Approved")}>{text.approve}</button><button type="button" className="account-secondary" disabled={busyId === comment.id} onClick={() => void moderate(comment, "Rejected")}>{text.reject}</button></div></>}
      </article>)}</div>}
      <nav className="discussion-pagination" aria-label={text.title}>
        <button type="button" disabled={loading || page === 1} onClick={() => setPage((value) => value - 1)}>{extra.previous}</button>
        <span>{extra.page} {page}</span>
        <button type="button" disabled={loading || comments.length < 50} onClick={() => setPage((value) => value + 1)}>{extra.next}</button>
      </nav>
    </section>
  );
}
