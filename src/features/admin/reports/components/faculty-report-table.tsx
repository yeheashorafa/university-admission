"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ReportsChartItem } from "../utils/admin-reports-analytics";

type FacultyReportTableProps = {
  scope?: string;
  /** Replaces the default line under the title. */
  description?: string;
  data: ReportsChartItem[] | null;
};

export function FacultyReportTable({ data, scope, description }: FacultyReportTableProps) {
  const t = useTranslations("reports");
  const tStates = useTranslations("admin.states");
  const locale = useLocale();

  const total = data ? data.reduce((sum, item) => sum + item.value, 0) : 0;

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card card-shadow">
      <div className="border-b border-border bg-muted/60 px-5 py-4">
        <h2 className="text-xl font-bold text-foreground">
          {t("facultyChart.title")}
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          {description ?? t("facultyChart.description")}
        </p>
        {scope ? <p className="mt-1 text-xs font-semibold text-muted-foreground">{scope}</p> : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-start">
          <thead className="border-b border-border bg-card text-sm text-muted-foreground">
            <tr>
              <th className="px-5 py-4 text-start font-semibold">
                {t("table.faculty")}
              </th>
              <th className="px-5 py-4 text-center font-semibold">
                {t("table.applications")}
              </th>
              <th className="px-5 py-4 text-start font-semibold sm:w-2/5">
                {t("table.percentage")}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {!data ? (
              <tr>
                <td colSpan={3} className="px-5 py-8 text-center">
                  <p className="text-sm font-bold text-destructive">
                    {tStates("reports.facultyLoadError")}
                  </p>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-5 py-8 text-center">
                  <p className="text-sm text-muted-foreground">{tStates("common.noData")}</p>
                </td>
              </tr>
            ) : (
              data.map((faculty) => {
              const percentage =
                total === 0 ? 0 : Math.round((faculty.value / total) * 100);

              return (
                <tr key={faculty.key} className="transition hover:bg-muted/60">
                  <td className="px-5 py-4">
                    <p className="break-words font-bold text-foreground">
                      {(locale === "ar" && faculty.labelAr) || (faculty.label ?? faculty.key)}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-center font-semibold text-primary">
                    {faculty.value}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {/* On a phone the bar gives way; the percentage it draws stays. */}
                      <div className="hidden h-2 flex-1 overflow-hidden rounded-full bg-border sm:block">
                        <div
                          className="h-full rounded-full bg-secondary"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span data-faculty-rate className="w-10 shrink-0 text-end text-sm font-bold text-primary">
                        {percentage}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
               })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}