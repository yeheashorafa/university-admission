"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { FacultyReportTable } from "@/features/admin/reports/components/faculty-report-table";
import { ProgramReportTable } from "@/features/admin/reports/components/program-report-table";
import type { ReportsChartItem } from "@/features/admin/reports/utils/admin-reports-analytics";
import type { ReportLabelCount } from "@/services/admin-reports.service";
import { BarList, ChartCard, ShowAsTable } from "./charts";
import { DeanReportsDataGate } from "./dean-reports-data";
import { ProgramAcceptance } from "./program-acceptance";
import { AcademicsSkeleton } from "./skeletons";

const toChartItems = (rows: ReportLabelCount[] | null) =>
  rows
    ? rows.map((item) => ({
        key: item.label,
        label: item.label,
        labelAr: item.label_ar,
        value: item.count,
      }))
    : null;

/** A chart of applications per faculty or program, with the report table behind it. */
function CountSection({
  title,
  description,
  errorText,
  data,
  table,
}: {
  title: string;
  description: string;
  errorText: string;
  data: ReportsChartItem[] | null;
  table: ReactNode;
}) {
  const tStates = useTranslations("admin.states");
  const locale = useLocale();

  return (
    <div className="flex min-w-0 flex-col">
      <ChartCard title={title} description={description}>
        {!data ? (
          <p role="alert" className="px-5 py-8 text-center text-sm font-bold text-destructive">{errorText}</p>
        ) : data.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">{tStates("common.noData")}</p>
        ) : (
          <BarList
            data={data.map((item) => ({
              key: item.key,
              label: (locale === "ar" && item.labelAr) || (item.label ?? item.key),
              value: item.value,
              text: String(item.value),
            }))}
          />
        )}
      </ChartCard>
      {data?.length ? <ShowAsTable>{table}</ShowAsTable> : null}
    </div>
  );
}

export function DeanReportsAcademicsTab() {
  const t = useTranslations("reports");
  const tStates = useTranslations("admin.states");
  // The report has no seat capacity: the percentage is each faculty's share of the applications.
  const facultyDescription = useTranslations("admin.deanReports.academics")("facultyDescription");

  return (
    <DeanReportsDataGate skeleton={<AcademicsSkeleton />}>
      {(reports) => {
        const faculties = toChartItems(reports.byFaculty);
        const programs = toChartItems(reports.byProgram);

        return (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <CountSection
              title={t("facultyChart.title")}
              description={facultyDescription}
              errorText={tStates("reports.facultyLoadError")}
              data={faculties}
              table={<FacultyReportTable data={faculties} description={facultyDescription} />}
            />
            <CountSection
              title={t("programChart.title")}
              description={t("programChart.description")}
              errorText={tStates("reports.programLoadError")}
              data={programs}
              table={<ProgramReportTable data={programs} />}
            />
            <div className="min-w-0 lg:col-span-2">
              <ProgramAcceptance report={reports.acceptanceRate} />
            </div>
          </div>
        );
      }}
    </DeanReportsDataGate>
  );
}
