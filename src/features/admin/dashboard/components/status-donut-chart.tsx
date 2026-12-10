"use client";

import { useLocale, useTranslations } from "next-intl";
import type { AdminDashboardStatusCount } from "@/services/admin-dashboard.service";
import { DashboardCardShell } from "./dashboard-card-shell";
import { statusColor } from "./dashboard-chart-colors";

const RADIUS = 48;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type StatusDonutChartProps = {
  data?: AdminDashboardStatusCount[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
};

export function StatusDonutChart({ data, isLoading, isError, onRetry }: StatusDonutChartProps) {
  const t = useTranslations("admin.dashboard.overview");
  const statusT = useTranslations("admin.applicationWorkflow.statuses");
  const locale = useLocale();
  const numberFormat = new Intl.NumberFormat(locale.startsWith("ar") ? "ar-EG-u-nu-latn" : locale);

  const rows = (data ?? []).filter((row) => row.count > 0);
  const total = rows.reduce((sum, row) => sum + row.count, 0);

  const segments = rows.map((row, index) => ({
    ...row,
    length: (row.count / total) * CIRCUMFERENCE,
    offset: (rows.slice(0, index).reduce((sum, previous) => sum + previous.count, 0) / total) * CIRCUMFERENCE,
  }));

  return (
    <DashboardCardShell
      title={t("charts.byStatus")}
      description={t("charts.byStatusDescription")}
      isLoading={isLoading}
      isError={isError}
      isEmpty={total === 0}
      onRetry={onRetry}
      skeletonClassName="h-64"
    >
      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <svg
          viewBox="0 0 120 120"
          className="size-44 shrink-0 -rotate-90"
          role="img"
          aria-label={t("charts.byStatus")}
        >
          <circle cx="60" cy="60" r={RADIUS} fill="none" strokeWidth="14" className="stroke-muted" />
          {segments.map((segment) => (
            <circle
              key={segment.status}
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth="14"
              stroke={statusColor(segment.status)}
              strokeDasharray={`${segment.length} ${CIRCUMFERENCE - segment.length}`}
              strokeDashoffset={-segment.offset}
            >
              <title>{`${statusT(segment.status)}: ${numberFormat.format(segment.count)}`}</title>
            </circle>
          ))}
          <g className="rotate-90 origin-center">
            <text
              x="60"
              y="58"
              textAnchor="middle"
              className="fill-foreground text-[18px] font-bold"
            >
              {numberFormat.format(total)}
            </text>
            <text x="60" y="73" textAnchor="middle" className="fill-muted-foreground text-[8px]">
              {t("charts.total")}
            </text>
          </g>
        </svg>

        <ul className="w-full space-y-2.5">
          {segments.map((segment) => (
            <li key={segment.status} className="flex items-center gap-3 text-sm">
              <span
                className="size-3 shrink-0 rounded-full"
                style={{ backgroundColor: statusColor(segment.status) }}
                aria-hidden="true"
              />
              <span className="flex-1 text-foreground">{statusT(segment.status)}</span>
              <span className="font-semibold tabular-nums text-foreground">
                {numberFormat.format(segment.count)}
              </span>
              <span className="w-12 text-end text-xs tabular-nums text-muted-foreground">
                {numberFormat.format(Math.round((segment.count / total) * 100))}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </DashboardCardShell>
  );
}
