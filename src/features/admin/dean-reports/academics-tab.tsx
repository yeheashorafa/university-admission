"use client";

import { FacultyReportTable } from "@/features/admin/reports/components/faculty-report-table";
import { ProgramReportTable } from "@/features/admin/reports/components/program-report-table";
import type { ReportLabelCount } from "@/services/admin-reports.service";
import { DeanReportsDataGate } from "./dean-reports-data";

const toChartItems = (rows: ReportLabelCount[] | null) =>
  rows
    ? rows.map((item) => ({
        key: item.label,
        label: item.label,
        labelAr: item.label_ar,
        value: item.count,
      }))
    : null;

export function DeanReportsAcademicsTab() {
  return (
    <DeanReportsDataGate>
      {(reports) => (
        <div className="grid grid-cols-1 gap-6">
          <FacultyReportTable data={toChartItems(reports.byFaculty)} />
          <ProgramReportTable data={toChartItems(reports.byProgram)} />
        </div>
      )}
    </DeanReportsDataGate>
  );
}
