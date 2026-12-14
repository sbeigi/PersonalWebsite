"use client";

import { useEffect, useRef } from "react";
import type { Locale } from "@/i18n/locales";

type PublicKind = "Page" | "Article" | "Project" | "Resource";

export function PageViewTracker({ kind, locale, slug }: Readonly<{ kind: PublicKind; locale: Locale; slug: string }>) {
  const lastSentKey = useRef("");
  const routeKey = `${kind}:${locale}:${slug}`;

  useEffect(() => {
    if (lastSentKey.current === routeKey) return;
    lastSentKey.current = routeKey;
    void (async () => {
      try {
        const csrfResponse = await fetch("/api/backend/auth/csrf", { cache: "no-store", credentials: "same-origin" });
        if (!csrfResponse.ok) return;
        const { token } = await csrfResponse.json() as { token: string };
        await fetch("/api/backend/analytics/page-view", {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: { "content-type": "application/json", "x-csrf-token": token },
          body: JSON.stringify({ kind, locale, slug }),
        });
      } catch { /* Public rendering must not depend on analytics availability. */ }
    })();
  }, [kind, locale, routeKey, slug]);

  return null;
}
