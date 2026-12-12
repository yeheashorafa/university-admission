"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { FileText } from "lucide-react";
import { AcceptanceRateTile } from "@/features/admin/reports/components/acceptance-rate-tile";
import { ApplicationStatusReport } from "@/features/admin/reports/components/application-status-report";
import { reportPeriod } from "@/services/admin-reports.service";
import { DeanReportsDataGate } from "./dean-reports-data";
import { KpiCard } from "./kpi-card";
import { parseReportRange } from "./report-range";
import { StagePipeline } from "./stage-pipeline";

export function DeanReportsOverviewTab() {
  const t = useTranslations();
  const periodT = useTranslations("admin.reports.period");
  const period = reportPeriod(parseReportRange(useSearchParams()));

  return (
    <DeanReportsDataGate
      above={(reports, range) => (
        <AcceptanceRateTile audience="admissionDean" range={range} report={reports?.acceptanceRate} />
      )}
    >
      {(reports) => {
        const statusDistribution = reports.byStatus
          ? reports.byStatus.map((item) => ({ key: item.label, label: item.label, value: item.count }))
          : null;
        const totalApplications = Array.isArray(reports.byStatus)
          ? reports.byStatus.reduce((acc, curr) => acc + curr.count, 0)
          : null;

        return (
          <>
            <StagePipeline
              rows={reports.byStatus}
              scope={t("admin.deanReports.pipeline.scope", { period: periodT(period.key, period.values) })}
            />
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <KpiCard
                title={t("admin.totalApplications")}
                icon={<FileText className="size-5" />}
                iconClassName="bg-primary/10 text-primary"
                value={totalApplications ?? t("profile.unavailable")}
                valueClassName="text-primary"
                caption={t("admin.deanReports.page.p3")}
              />
            </section>
            <ApplicationStatusReport data={statusDistribution} />
          </>
        );
      }}
    </DeanReportsDataGate>
  );
}
