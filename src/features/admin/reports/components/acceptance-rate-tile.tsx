"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { APP_TIME_ZONE } from "@/lib/datetime";
import {
  exportAcceptanceRateReport,
  reportPeriod,
  type AcceptanceRateReport,
  type ReportDateRange,
} from "@/services/admin-reports.service";

/** Accepted and decided counts across programs, or undefined when there is no report. */
export function acceptanceTotals(report: AcceptanceRateReport | null | undefined) {
  return report?.rows.reduce(
    (sum, row) => ({
      accepted: sum.accepted + (row.numerator ?? row.accepted),
      decided: sum.decided + (row.denominator ?? (row.accepted + row.rejected)),
    }),
    { accepted: 0, decided: 0 }
  );
}

/** Downloads the acceptance rate report as Excel. */
export function useAcceptanceRateExport(audience: "admin" | "admissionDean", range: ReportDateRange) {
  const t = useTranslations("admin.reports.acceptanceTile");
  const [exporting, setExporting] = useState(false);

  async function exportReport() {
    setExporting(true);
    try {
      const { blob, filename } = await exportAcceptanceRateReport(audience, range);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.append(link);
      try {
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      toast.error(t("exportFailed"));
    } finally {
      setExporting(false);
    }
  }

  return { exporting, exportReport };
}

export function AcceptanceRateTile({
  audience,
  range = {},
  report,
  cycleLabel,
  facultyLabel,
}: {
  audience: "admin" | "admissionDean";
  /** Omitted for the default period (all time, every cycle). */
  range?: ReportDateRange;
  /** `undefined` while loading, `null` when the request failed. */
  report?: AcceptanceRateReport | null;
  /** Name of the selected admission cycle; omitted when every cycle is covered. */
  cycleLabel?: string;
  /** Name of the selected faculty; omitted when every faculty is covered. */
  facultyLabel?: string;
}) {
  const t = useTranslations("admin.reports.acceptanceTile");
  const periodT = useTranslations("admin.reports.period");
  const reportsT = useTranslations("admin.reports");
  const scopeT = useTranslations("admin.reports.scope");
  const format = useFormatter();
  const period = reportPeriod(range);
  const cyclePeriod = cycleLabel ? periodT("cycle", { name: cycleLabel }) : periodT(period.key, period.values);
  const periodText = facultyLabel ? `${cyclePeriod} · ${facultyLabel}` : cyclePeriod;
  const { exporting, exportReport } = useAcceptanceRateExport(audience, range);
  const totals = acceptanceTotals(report);
  const snapshot = report?.snapshot;
  const generatedAt = snapshot ? new Date(snapshot.generatedAt) : null;

  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground">{t("title")}</h2>
        <p className="mt-1 text-2xl font-bold text-primary">
          {totals?.decided
            ? format.number(totals.accepted / totals.decided, { style: "percent", maximumFractionDigits: 1 })
            : report === undefined ? t("loading") : t("unavailable")}
          <span className="text-sm font-semibold text-muted-foreground">
            {" · "}{cycleLabel ?? reportsT("allCycles")}{" · "}{facultyLabel ?? reportsT("allFaculties")}
          </span>
        </p>
        {totals?.decided ? (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("counts", { accepted: totals.accepted, decided: totals.decided })}
            </p>
            <p className="mt-1 text-xs font-semibold text-muted-foreground">
              {scopeT("decisions", { period: periodText })}
            </p>
          </>
        ) : null}
        {report === null && (
          <p role="alert" className="mt-1 text-sm text-destructive">{t("loadFailed")}</p>
        )}
        {report && !totals?.decided && (
          <p className="mt-1 text-sm text-muted-foreground">
            {t("noDecisions", { period: periodText })}
          </p>
        )}
        {snapshot && generatedAt && Number.isFinite(generatedAt.getTime()) && (
          <p className="mt-1 text-sm text-muted-foreground">
            {t("snapshot", {
              from: snapshot.periodStart,
              to: snapshot.periodEnd,
              generatedAt: format.dateTime(generatedAt, { dateStyle: "medium", timeStyle: "short", timeZone: APP_TIME_ZONE }),
            })}
          </p>
        )}
      </div>
      <button
        type="button"
        disabled={exporting}
        onClick={exportReport}
        className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold transition hover:bg-muted disabled:opacity-50"
      >
        <Download className="size-4" aria-hidden="true" />
        {t(exporting ? "exporting" : "export")}
      </button>
    </section>
  );
}
