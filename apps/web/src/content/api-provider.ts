import "server-only";
import type { PublicMetadata, PublicStructured } from "@/content/cms-contract";
import type { Locale } from "@/i18n/locales";

export type PublicContentKind = "Page" | "Article" | "Project" | "Resource";
export type ApiPublicItem = Readonly<{
  id: string;
  variantId?: string;
  kind: string;
  locale: Locale;
  slug: string;
  title: string;
  summary: string | null;
  body?: string;
  seo?: Readonly<{ title: string | null; description: string | null }>;
  imageAltText?: string | null;
  isFeatured?: boolean;
  featuredOrder?: number | null;
  heroPrimaryActionLabel?: string | null;
  heroPrimaryActionHref?: string | null;
  heroSecondaryActionLabel?: string | null;
  heroSecondaryActionHref?: string | null;
  publishedAt: string | null;
  version?: string;
  category?: string | null;
  metadata?: PublicMetadata;
  structured?: PublicStructured | null;
}>;

export class ContentServiceUnavailableError extends Error {
  constructor(message = "Public content service is unavailable") {
    super(message);
    this.name = "ContentServiceUnavailableError";
  }
}

function apiBaseUrl() {
  const value = process.env.API_BASE_URL?.trim().replace(/\/$/, "");
  if (!value) throw new ContentServiceUnavailableError("API_BASE_URL is not configured");
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseItem(value: unknown): ApiPublicItem {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.kind !== "string" ||
      typeof value.locale !== "string" || !["fa", "en", "tr"].includes(value.locale) ||
      (value.variantId !== undefined && typeof value.variantId !== "string") ||
      typeof value.slug !== "string" || typeof value.title !== "string" ||
      !(typeof value.summary === "string" || value.summary === null) ||
      !(typeof value.publishedAt === "string" || value.publishedAt === null) ||
      (value.body !== undefined && typeof value.body !== "string") ||
      (value.imageAltText !== undefined && value.imageAltText !== null && typeof value.imageAltText !== "string") ||
      (value.isFeatured !== undefined && typeof value.isFeatured !== "boolean") ||
      (value.featuredOrder !== undefined && value.featuredOrder !== null && typeof value.featuredOrder !== "number") ||
      (value.heroPrimaryActionLabel !== undefined && value.heroPrimaryActionLabel !== null && typeof value.heroPrimaryActionLabel !== "string") ||
      (value.heroPrimaryActionHref !== undefined && value.heroPrimaryActionHref !== null && typeof value.heroPrimaryActionHref !== "string") ||
      (value.heroSecondaryActionLabel !== undefined && value.heroSecondaryActionLabel !== null && typeof value.heroSecondaryActionLabel !== "string") ||
      (value.heroSecondaryActionHref !== undefined && value.heroSecondaryActionHref !== null && typeof value.heroSecondaryActionHref !== "string")) {
    throw new ContentServiceUnavailableError("Public content response has an invalid shape");
  }
  return value as ApiPublicItem;
}

async function requestPublic(path: string): Promise<Response> {
  try {
    return await fetch(`${apiBaseUrl()}/api/v1/public/${path}`, {
      cache: "no-store",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    throw new ContentServiceUnavailableError();
  }
}

export async function getPublicItem(kind: PublicContentKind, locale: Locale, slug: string): Promise<ApiPublicItem | null> {
  const response = await requestPublic(`${kind}/${locale}/${encodeURIComponent(slug)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new ContentServiceUnavailableError(`Public content service returned ${response.status}`);
  try {
    const item = parseItem(await response.json());
    if (item.locale !== locale || item.slug !== slug || item.kind.toLowerCase() !== kind.toLowerCase()) return null;
    return item;
  } catch (error) {
    if (error instanceof ContentServiceUnavailableError) throw error;
    throw new ContentServiceUnavailableError("Public content service returned invalid JSON");
  }
}

export async function listPublicItems(kind: PublicContentKind, locale: Locale, featured = false): Promise<readonly ApiPublicItem[]> {
  const items = new Map<string, ApiPublicItem>();
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({ page: String(page), pageSize: "100" });
    if (featured) params.set("featured", "true");
    const response = await requestPublic(`${kind}/${locale}?${params}`);
    if (!response.ok) throw new ContentServiceUnavailableError(`Public content service returned ${response.status}`);
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new ContentServiceUnavailableError("Public content service returned invalid JSON");
    }
    if (!isRecord(payload) || !Array.isArray(payload.items) || typeof payload.hasMore !== "boolean" || payload.page !== page
        || (payload.hasMore && payload.items.length !== 100)) {
      throw new ContentServiceUnavailableError("Public list response has an invalid shape");
    }
    for (const value of payload.items) {
      const item = parseItem(value);
      if (item.locale !== locale || item.kind.toLowerCase() !== kind.toLowerCase() || !item.slug)
        throw new ContentServiceUnavailableError("Public list response has an unexpected locale or content type");
      items.set(item.id, item);
    }
    if (!payload.hasMore) return [...items.values()];
  }
}
