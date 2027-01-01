"use client";

import type { ReactNode } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import type { DeanApplicationFigures } from "@/services/dean-reports.service";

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

/**
 * What goes under the acceptance rate: the decided applications it was made from, then, smaller, the share accepted
 * of all applications. The two answer different questions, so each names its own denominator.
 */
export function RateSample({ figures }: { figures: Pick<DeanApplicationFigures, "acceptance_rate" | "progress_rate" | "cancelled_acceptances"> }) {
  const t = useTranslations("admin.deanReports.figures");
  const rateText = useRateText();
  const { acceptance_rate: acceptance, progress_rate: progress } = figures;
  // An older server: its counts are out of all applications, so the rate stands alone rather than mislabelled.
  if (!progress) return null;
  if (progress.denominator === 0) return <>{t("noRate")}</>;

  return (
    <>
      <span className="block">
        {acceptance.denominator === 0
          ? t("noDecided")
          : t("ofDecided", { accepted: acceptance.numerator, decided: acceptance.denominator })}
      </span>
      <span data-progress-rate className="block text-[0.6875rem]">
        {/* Isolated: side by side in Arabic, the percentage and the first count would swap places. */}
        <bdi>{rateText(progress.rate)}</bdi> <bdi>{t("ofAll", { accepted: progress.numerator, total: progress.denominator })}</bdi>
      </span>
      <CancelledAcceptances count={figures.cancelled_acceptances} />
    </>
  );
}

/** Why the rate counts more acceptances than are accepted now. Nothing when they agree, or when the server does not say. */
export function CancelledAcceptances({ count = 0 }: { count?: number }) {
  const t = useTranslations("admin.deanReports.figures");
  return count > 0 ? <span data-cancelled-acceptances className="mt-1 block font-semibold text-foreground">{t("cancelledAcceptances", { count })}</span> : null;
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
