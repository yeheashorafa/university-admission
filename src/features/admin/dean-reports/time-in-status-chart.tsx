"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatDurationMinutes } from "@/lib/datetime";
import type { ReportTimeInStatus } from "@/services/admin-reports.service";
import { BarList, ChartCard, ShowAsTable } from "./charts";
import { TimeInStatusTable } from "./time-in-status-table";

/** Average time per status as sorted bars, with the same rows as a table. */
export function TimeInStatusChart({ rows }: { rows: ReportTimeInStatus[] | null }) {
  const t = useTranslations();
  const tStatus = useTranslations("admin.applicationWorkflow.statuses");
  const locale = useLocale();

  return (
    <div className="flex min-w-0 flex-col">
      <ChartCard
        title={t("admin.deanReports.timeInStatus.title")}
        description={t("admin.deanReports.timeInStatus.description")}
      >
        {!rows ? (
          <p role="alert" className="px-5 py-8 text-center text-sm font-bold text-destructive">
            {t("admin.deanReports.timeInStatus.loadError")}
          </p>
        ) : rows.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t("admin.states.common.noData")}</p>
        ) : (
          <BarList
            data={rows.map((row) => ({
              key: row.label,
              label: tStatus.has(row.label) ? tStatus(row.label) : row.label,
              value: row.average_minutes ?? null,
              text:
                row.average_minutes == null
                  ? t("profile.unavailable")
                  : formatDurationMinutes(row.average_minutes, locale),
            }))}
          />
        )}
      </ChartCard>
      {rows?.length ? (
        <ShowAsTable>
          <TimeInStatusTable rows={rows} />
        </ShowAsTable>
      ) : null}
    </div>
  );
}
