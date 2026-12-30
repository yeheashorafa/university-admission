"use client";

import { useTranslations } from "next-intl";
import { DeanReportsDataGate } from "./dean-reports-data";
import { OverviewSkeleton } from "./skeletons";
import { OverviewFigures } from "./overview-figures";
import { StagePipeline } from "./stage-pipeline";
import { OverviewDetails } from "./overview-details";

export function DeanReportsOverviewTab() {
  const t = useTranslations("admin.deanReports.pipeline");
  const periodT = useTranslations("admin.reports.period");
  // No dates are sent, so the reports cover the backend's default period: all time.
  const periodText = periodT("all");

  return (
    <DeanReportsDataGate skeleton={<OverviewSkeleton />}>
      {(reports) => (
        <>
          <StagePipeline rows={reports.byStatus} scope={t("scope", { period: periodText })} />
          <OverviewFigures
            byStatus={reports.byStatus}
            acceptanceRate={reports.acceptanceRate}
            periodText={periodText}
          />
          <OverviewDetails reports={reports} />
        </>
      )}
    </DeanReportsDataGate>
  );
}
