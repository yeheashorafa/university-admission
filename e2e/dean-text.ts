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
