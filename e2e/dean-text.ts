import { createTranslator } from "next-intl";
import ar from "../src/messages/ar.json" with { type: "json" };
import en from "../src/messages/en.json" with { type: "json" };

/**
 * A dean-reports message as a reader sees it: the ICU plural applied and the `<n>` tags dropped, so a scenario can
 * compare it with the page's text. `key` is under `admin.deanReports`.
 */
export function deanText(key: string, values: Record<string, string | number> = {}, locale: "ar" | "en" = "ar"): string {
  const t = createTranslator({ locale, messages: locale === "ar" ? ar : en, namespace: "admin.deanReports" });
  return t.markup(key as never, { ...values, n: (chunks: string) => chunks } as never);
}

type Part = { key: string; values?: Record<string, unknown> };

/** An answer sentence's parts as the reader sees them, joined with a space, as the page renders them. */
export function sentenceText(parts: Part[], locale: "ar" | "en" = "ar"): string {
  const resolve = (value: unknown): string | number => {
    if (typeof value === "number" || typeof value === "string") return value;
    const object = value as { count?: string; value?: number; sample?: { numerator: number; denominator: number }; part?: Part; percent?: number | null };
    // As useRateText formats it: one decimal, a dash when there is no rate.
    if ("percent" in object) return object.percent === null || object.percent === undefined ? "—" : new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(object.percent / 100);
    if (object.count) return deanText(`count.${object.count}`, { count: object.value! }, locale);
    if (object.sample) return deanText("figures.ofDecided", { accepted: object.sample.numerator, decided: object.sample.denominator }, locale);
    if (object.part) return render(object.part);
    throw new Error(`no text for ${JSON.stringify(value)}`);
  };
  const render = (part: Part): string =>
    deanText(part.key, Object.fromEntries(Object.entries(part.values ?? {}).map(([name, value]) => [name, resolve(value)])), locale);
  return parts.map(render).join(" ");
}
