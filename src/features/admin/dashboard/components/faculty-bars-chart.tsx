"use client";

import { useLocale, useTranslations } from "next-intl";
import type { AdminDashboardFacultyCount } from "@/services/admin-dashboard.service";
import { DashboardCardShell } from "./dashboard-card-shell";

const MAX_BARS = 8;

type FacultyBarsChartProps = {
  data?: AdminDashboardFacultyCount[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
};

export function FacultyBarsChart({ data, isLoading, isError, onRetry }: FacultyBarsChartProps) {
  const t = useTranslations("admin.dashboard.overview");
  const locale = useLocale();
  const isArabic = locale.startsWith("ar");
  const numberFormat = new Intl.NumberFormat(isArabic ? "ar-EG-u-nu-latn" : locale);

  const rows = (data ?? []).filter((row) => row.count > 0);
  const shown = rows.slice(0, MAX_BARS);
  const rest = rows.slice(MAX_BARS).reduce((sum, row) => sum + row.count, 0);
  const max = Math.max(1, ...shown.map((row) => row.count), rest);

  const bars = [
    ...shown.map((row) => ({
      key: String(row.faculty_id),
      label: (isArabic ? row.name_ar || row.name_en : row.name_en || row.name_ar) ?? "—",
      count: row.count,
    })),
    ...(rest > 0 ? [{ key: "others", label: t("charts.others"), count: rest }] : []),
  ];

  return (
    <DashboardCardShell
      title={t("charts.byFaculty")}
      description={t("charts.byFacultyDescription")}
      isLoading={isLoading}
      isError={isError}
      isEmpty={bars.length === 0}
      onRetry={onRetry}
      skeletonClassName="h-64"
    >
      <ul className="space-y-3.5">
        {bars.map((bar) => (
          <li key={bar.key}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate text-foreground" title={bar.label}>
                {bar.label}
              </span>
              <span className="font-semibold tabular-nums text-foreground">
                {numberFormat.format(bar.count)}
              </span>
            </div>
            <div
              className="h-2.5 overflow-hidden rounded-full bg-muted"
              role="img"
              aria-label={`${bar.label}: ${numberFormat.format(bar.count)}`}
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.max(2, (bar.count / max) * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </DashboardCardShell>
  );
}
