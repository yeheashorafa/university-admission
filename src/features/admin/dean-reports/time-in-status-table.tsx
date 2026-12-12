"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatDurationMinutes } from "@/lib/datetime";
import type { ReportTimeInStatus } from "@/services/admin-reports.service";

/** Average time per status, as the time-in-status report returns it. */
export function TimeInStatusTable({ rows }: { rows: ReportTimeInStatus[] | null }) {
  const t = useTranslations();
  const tStatus = useTranslations("admin.applicationWorkflow.statuses");
  const locale = useLocale();

  return (
    <section className="overflow-hidden rounded-[28px] border border-border bg-card shadow-[0px_12px_35px_rgba(118,188,33,0.07)]">
      <div className="border-b border-border bg-muted/60 px-5 py-4">
        <h2 className="text-xl font-bold text-primary">{t("admin.deanReports.timeInStatus.title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("admin.deanReports.timeInStatus.description")}</p>
      </div>
      {!rows ? (
        <p role="alert" className="px-5 py-8 text-center text-sm font-bold text-destructive">
          {t("admin.deanReports.timeInStatus.loadError")}
        </p>
      ) : rows.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t("admin.states.common.noData")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-start">
            <thead className="border-b border-border text-sm text-muted-foreground">
              <tr>
                <th className="px-5 py-4 text-start font-semibold">{t("admin.deanReports.timeInStatus.status")}</th>
                <th className="px-5 py-4 text-start font-semibold">{t("admin.deanReports.timeInStatus.average")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.label}>
                  <td className="px-5 py-4 font-bold text-foreground">
                    {tStatus.has(row.label) ? tStatus(row.label) : row.label}
                  </td>
                  <td className="px-5 py-4 text-foreground">
                    {row.average_minutes == null
                      ? t("profile.unavailable")
                      : formatDurationMinutes(row.average_minutes, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
