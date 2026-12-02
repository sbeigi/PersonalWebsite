import "server-only";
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

export async function listPublicItems(kind: PublicContentKind, locale: Locale): Promise<readonly ApiPublicItem[]> {
  const response = await requestPublic(`${kind}/${locale}`);
  if (!response.ok) throw new ContentServiceUnavailableError(`Public content service returned ${response.status}`);
  try {
    const payload: unknown = await response.json();
    if (!isRecord(payload) || !Array.isArray(payload.items)) throw new ContentServiceUnavailableError("Public list response has an invalid shape");
    return payload.items.map(parseItem).filter((item) =>
      item.locale === locale && item.kind.toLowerCase() === kind.toLowerCase() && Boolean(item.slug),
    );
  } catch (error) {
    if (error instanceof ContentServiceUnavailableError) throw error;
    throw new ContentServiceUnavailableError("Public content service returned invalid JSON");
  }
}
