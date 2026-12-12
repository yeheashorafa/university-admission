"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { reportPeriod } from "@/services/admin-reports.service";
import { DeanReportsDataGate } from "./dean-reports-data";
import { OverviewFigures } from "./overview-figures";
import { parseReportRange } from "./report-range";
import { StagePipeline } from "./stage-pipeline";

export function DeanReportsOverviewTab() {
  const t = useTranslations("admin.deanReports.pipeline");
  const periodT = useTranslations("admin.reports.period");
  const range = parseReportRange(useSearchParams());
  const period = reportPeriod(range);
  const periodText = periodT(period.key, period.values);

  return (
    <DeanReportsDataGate>
      {(reports) => (
        <>
          <StagePipeline rows={reports.byStatus} scope={t("scope", { period: periodText })} />
          <OverviewFigures
            byStatus={reports.byStatus}
            acceptanceRate={reports.acceptanceRate}
            range={range}
            periodText={periodText}
          />
        </>
      )}
    </DeanReportsDataGate>
  );
}
