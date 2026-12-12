"use client";

import type { ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useDeanDashboardQuery } from "@/hooks/queries/use-dean-queries";
import {
  acceptanceTotals,
  useAcceptanceRateExport,
} from "@/features/admin/reports/components/acceptance-rate-tile";
import { APP_TIME_ZONE } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import type { AcceptanceRateReport, ReportDateRange, ReportLabelCount } from "@/services/admin-reports.service";

const DASH = "—";

function Figure({ label, value, valueClassName, scope, children }: {
  label: string;
  value: ReactNode;
  valueClassName?: string;
  scope: string;
  children?: ReactNode;
}) {
  return (
    <div data-figure className="rounded-xl border border-border bg-card p-5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("mt-2 text-5xl font-semibold tabular-nums text-foreground", valueClassName)}>{value}</p>
      <p className="mt-2 text-xs text-muted-foreground">{scope}</p>
      {children}
    </div>
  );
}

export function OverviewFigures({
  byStatus,
  acceptanceRate,
  range,
  periodText,
}: {
  byStatus: ReportLabelCount[] | null;
  acceptanceRate: AcceptanceRateReport | null;
  range: ReportDateRange;
  /** The dates the report endpoints cover, e.g. "the last 30 days". */
  periodText: string;
}) {
  const t = useTranslations("admin.deanReports.overview");
  const tileT = useTranslations("admin.reports.acceptanceTile");
  const format = useFormatter();
  const dashboard = useDeanDashboardQuery();
  const { exporting, exportReport } = useAcceptanceRateExport("admissionDean", range);

  // Current figure from the dashboard: a missing field is shown as a dash, never as zero.
  const overdue = dashboard.data?.statistics?.pending_review_age?.over_7_days;
  const overdueScope =
    overdue != null ? t("currentState")
    : dashboard.isError ? t("overdueFailed")
    : dashboard.isPending ? tileT("loading")
    : t("overdueMissing");

  const totals = acceptanceTotals(acceptanceRate);
  const snapshot = acceptanceRate?.snapshot;
  const generatedAt = snapshot ? new Date(snapshot.generatedAt) : null;

  const rejected = byStatus
    ? (byStatus.find((row) => row.label === "rejected")?.count ?? 0)
    : null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <Figure
        label={t("overdue")}
        value={overdue ?? DASH}
        valueClassName={overdue ? "text-[#E0883A]" : undefined}
        scope={overdueScope}
      />
      <Figure
        label={tileT("title")}
        value={totals?.decided
          ? format.number(totals.accepted / totals.decided, { style: "percent", maximumFractionDigits: 1 })
          : DASH}
        valueClassName={totals?.decided ? "text-[var(--dean-positive,var(--primary))]" : undefined}
        scope={periodText}
      >
        {!acceptanceRate && <p role="alert" className="mt-1 text-xs text-destructive">{tileT("loadFailed")}</p>}
        {acceptanceRate && !totals?.decided && <p className="mt-1 text-xs text-muted-foreground">{t("noDecisions")}</p>}
        {snapshot && generatedAt && Number.isFinite(generatedAt.getTime()) && (
          <p className="mt-1 text-xs text-muted-foreground">
            {tileT("snapshot", {
              from: snapshot.periodStart,
              to: snapshot.periodEnd,
              generatedAt: format.dateTime(generatedAt, { dateStyle: "medium", timeStyle: "short", timeZone: APP_TIME_ZONE }),
            })}
          </p>
        )}
        <button
          type="button"
          disabled={exporting}
          onClick={exportReport}
          className="mt-2 text-xs font-semibold text-muted-foreground underline underline-offset-4 disabled:opacity-50"
        >
          {tileT(exporting ? "exporting" : "export")}
        </button>
      </Figure>
      <Figure label={t("rejected")} value={rejected ?? DASH} scope={periodText} />
    </div>
  );
}
