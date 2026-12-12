import type { ReportDateRange } from "@/services/admin-reports.service";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Reads the shared date filter from the URL. Malformed or inverted values are ignored. */
export function parseReportRange(params: { get(name: string): string | null }): ReportDateRange {
  const read = (name: string) => {
    const value = params.get(name);
    return value && DATE.test(value) && !Number.isNaN(Date.parse(value)) ? value : undefined;
  };
  const from = read("from");
  const to = read("to");
  return from && to && to < from ? {} : { from, to };
}

/** The query string that keeps the date filter, "" when there is none. */
export function reportRangeQuery({ from, to }: ReportDateRange): string {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const query = params.toString();
  return query ? `?${query}` : "";
}
