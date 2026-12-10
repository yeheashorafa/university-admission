import { extractApplicationsArray } from "./response";

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
const MAX_FETCH_ALL_PAGES = 50;

export type PageMeta = {
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
};

export type Paginated<T> = {
  items: T[];
  meta: PageMeta;
};

export type PageParams = {
  page?: number;
  per_page?: number;
};

function toPositiveInt(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
}

function readMeta(responseData: unknown): Record<string, unknown> | null {
  if (!responseData || typeof responseData !== "object") return null;
  const root = responseData as Record<string, unknown>;
  const data = root.data && typeof root.data === "object" ? (root.data as Record<string, unknown>) : null;
  const candidates = [data?.meta, root.meta];
  for (const candidate of candidates) {
    if (candidate && typeof candidate === "object") return candidate as Record<string, unknown>;
  }
  return null;
}

/**
 * Reads a Laravel-paginated response (`{ data: { data: [], meta } }` or `{ data: [], meta }`).
 * When no `meta` is present the whole array is treated as a single page.
 */
export function extractPaginated<T>(responseData: unknown): Paginated<T> {
  const items = extractApplicationsArray<T>(responseData);
  const meta = readMeta(responseData);

  return {
    items,
    meta: {
      current_page: toPositiveInt(meta?.current_page) ?? 1,
      last_page: toPositiveInt(meta?.last_page) ?? 1,
      total: toPositiveInt(meta?.total) ?? items.length,
      per_page: toPositiveInt(meta?.per_page) ?? Math.max(items.length, DEFAULT_PAGE_SIZE),
    },
  };
}

/** Drops empty values and the "all" sentinel so they are not sent as filters. */
export function cleanQueryParams<T extends Record<string, unknown>>(params?: T): Partial<T> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value === undefined || value === null || value === "" || value === "all") continue;
    cleaned[key] = value;
  }
  return cleaned as Partial<T>;
}

/** Walks every page (100 rows at a time) for consumers that need the full list, e.g. dropdown options. */
export async function fetchAllPages<T>(
  fetchPage: (page: number, perPage: number) => Promise<Paginated<T>>
): Promise<T[]> {
  const collected: T[] = [];
  let page = 1;
  let lastPage = 1;

  do {
    const result = await fetchPage(page, MAX_PAGE_SIZE);
    collected.push(...result.items);
    lastPage = result.meta.last_page;
    page += 1;
  } while (page <= lastPage && page <= MAX_FETCH_ALL_PAGES);

  return collected;
}
