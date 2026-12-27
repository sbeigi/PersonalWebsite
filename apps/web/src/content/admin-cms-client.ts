import { cmsText, type CmsLabel } from "@/i18n/cms-copy";
import type { Locale } from "@/i18n/locales";

export type ContentPage<T> = { items: T[]; page: number; hasMore: boolean };
export type PagedResult<T> = ContentPage<T> & { pageSize: number };
export type Choice = { id: string; label: string };

export class CmsRequestError extends Error {
  constructor(public readonly status: number, public readonly code?: string) { super(code ?? String(status)); }
}

export async function readCms<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/backend/${path}`, { cache: "no-store", signal });
  if (!response.ok) throw new CmsRequestError(response.status);
  return response.json() as Promise<T>;
}

export async function allAdminContent<T>(filters: URLSearchParams, signal?: AbortSignal): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    const query = new URLSearchParams(filters);
    query.set("page", String(page));
    query.set("pageSize", "100");
    const result = await readCms<ContentPage<T>>(`content?${query}`, signal);
    if (!Array.isArray(result.items) || result.page !== page || typeof result.hasMore !== "boolean")
      throw new CmsRequestError(503);
    items.push(...result.items);
    if (!result.hasMore) return items;
  }
}

export async function allCmsPages<T>(pathForPage: (page: number, pageSize: number) => string, signal?: AbortSignal): Promise<T[]> {
  const pageSize = 100;
  const items: T[] = [];
  for (let page = 1; page <= 1000; page++) {
    const result = await readCms<PagedResult<T>>(pathForPage(page, pageSize), signal);
    if (!Array.isArray(result.items) || result.page !== page || result.pageSize !== pageSize || typeof result.hasMore !== "boolean")
      throw new CmsRequestError(503);
    items.push(...result.items);
    if (!result.hasMore) return items;
  }
  throw new CmsRequestError(503);
}

export async function writeCms<T>(path: string, method: "POST" | "PUT" | "DELETE", data?: object, version?: string, sharedVersion?: string): Promise<T> {
  const { token } = await readCms<{ token: string }>("auth/csrf");
  const headers = new Headers({ "x-csrf-token": token });
  if (version) headers.set("if-match", `"${version}"`);
  if (sharedVersion) headers.set("if-match-shared", `"${sharedVersion}"`);
  if (data) headers.set("content-type", "application/json");
  const response = await fetch(`/api/backend/${path}`, { method, headers, body: data ? JSON.stringify(data) : undefined, cache: "no-store" });
  if (!response.ok) {
    const error = await response.json().catch(() => undefined) as { error?: string } | undefined;
    throw new CmsRequestError(response.status, error?.error);
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

export function cmsError(locale: Locale, error: unknown) {
  let label: CmsLabel = "unavailable";
  if (error instanceof CmsRequestError) {
    if (error.code === "published_variants_exist" || error.code === "published_content_exists") label = "publishedBlock";
    else if (error.code === "taxonomy_referenced") label = "taxonomyBlocked";
    else if (error.code === "duplicate_name") label = "duplicate";
    else if (error.status === 428 || error.code === "version_conflict") label = "conflict";
    else if (error.status === 400 || error.status === 409) label = "invalid";
  }
  return cmsText(locale, label);
}
