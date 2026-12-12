"use client";

import { useTranslations } from "next-intl";
import type { ReportsChartItem } from "../utils/admin-reports-analytics";

type ApplicationStatusReportProps = {
  scope?: string;
  data: ReportsChartItem[] | null;
};

export function ApplicationStatusReport({ data, scope }: ApplicationStatusReportProps) {
  const t = useTranslations("reports");
  const tStates = useTranslations("admin.states");
  const tStatus = useTranslations("admin.applicationWorkflow.statuses");

  const total = data ? data.reduce((sum, item) => sum + item.value, 0) : 0;

  return (
    <section className="rounded-[28px] border border-border bg-card p-6 shadow-[0px_12px_35px_rgba(118,188,33,0.07)]">
      <div className="mb-6 border-b border-border pb-4">
        <h2 className="text-xl font-bold text-primary">
          {t("statusChart.title")}
        </h2>

        <p className="mt-2 text-sm text-muted-foreground">
          {t("statusChart.description")}
        </p>
        {scope ? <p className="mt-1 text-xs font-semibold text-muted-foreground">{scope}</p> : null}
      </div>

      <div className="space-y-5">
        {!data ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-sm font-bold text-destructive">{tStates("reports.statusLoadError")}</p>
          </div>
        ) : (
          data.map((item) => {
          const percentage = total === 0 ? 0 : Math.round((item.value / total) * 100);

          return (
            <div key={item.key}>
              <div className="mb-2 flex items-center justify-between gap-4">
                <div>
                <p className="font-semibold text-foreground">
                  {item.label === undefined
                    ? t(`statusChart.${item.key}`)
                    : tStatus.has(item.label) ? tStatus(item.label) : item.label}
                </p>

                  <p className="text-sm text-muted-foreground">
                    {item.value} {t("applications")}
                  </p>
                </div>

                <span className="font-bold text-primary">
                  {percentage}%
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-border">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
           })
            )}
      </div>
    </section>
  );
}