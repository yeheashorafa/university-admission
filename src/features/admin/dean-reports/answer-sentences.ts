import type { DeanRate } from "@/services/dean-reports.service";

/** The count forms in `admin.deanReports.count`; each gives the noun its right plural in Arabic. */
export type CountKind = "students" | "applications" | "applicationsGen" | "days";

/**
 * A value in a sentence template:
 * - a number or a name, passed as is (a number is plural-selected and isolated by the template's `<n>` tag);
 * - a counted noun, rendered with `count.<kind>`;
 * - a decided sample, rendered with `figures.ofDecided`;
 * - a rate (0–100, or null), rendered as a percentage.
 */
export type SentenceValue =
  | number
  | string
  | { count: CountKind; value: number }
  | { sample: DeanRate }
  | { percent: number | null }
  | { part: SentencePart };

/** One sentence of an answer: a message key under `admin.deanReports` and the values its template takes. */
export type SentencePart = { key: string; values?: Record<string, SentenceValue> };

export const counted = (count: CountKind, value: number): SentenceValue => ({ count, value });
