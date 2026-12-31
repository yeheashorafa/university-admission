"use client";

import type { ReactNode } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import type { DeanRate } from "@/services/dean-reports.service";

export const DASH = "—";

/** The name in the page's language, falling back to the other one the backend sent. */
export function useLocalName() {
  const locale = useLocale();
  return (label: string | null, labelAr: string | null) =>
    (locale === "ar" ? labelAr || label : label || labelAr) ?? DASH;
}

/** A backend rate (0–100, one decimal) as a percentage. A null rate has no denominator, so it is a dash, never 0%. */
export function useRateText() {
  const format = useFormatter();
  return (rate: number | null) =>
    rate === null ? DASH : format.number(rate / 100, { style: "percent", maximumFractionDigits: 1 });
}

/** The counts a rate was made from, so the size of the sample is always visible. */
export function RateSample({ rate }: { rate: DeanRate }) {
  const t = useTranslations("admin.deanReports.figures");
  return <>{rate.denominator === 0 ? t("noRate") : t("ofTotal", { numerator: rate.numerator, denominator: rate.denominator })}</>;
}

/** Secondary figures, closed until asked for. */
export function AdvancedDetails({ children }: { children: ReactNode }) {
  const t = useTranslations("admin.deanReports.figures");
  return (
    <details data-advanced className="min-w-0 rounded-xl border border-border bg-card">
      <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-foreground hover:text-primary">
        {t("advanced")}
      </summary>
      <div className="flex min-w-0 flex-col gap-6 border-t border-border p-4 sm:p-5">{children}</div>
    </details>
  );
}

export function ReportLoadError({ text }: { text?: string }) {
  const t = useTranslations("admin.deanReports.figures");
  return (
    <p role="alert" className="rounded-xl border border-border bg-card p-5 text-sm font-semibold text-destructive">
      {text ?? t("loadError")}
    </p>
  );
}
