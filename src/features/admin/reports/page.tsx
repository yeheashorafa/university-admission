"use client";

import { useMemo, useState } from "react";
import { DataState } from "@/components/common/data-state";
import { DashboardSkeleton } from "@/components/common/loading/dashboard-skeleton";
import { useLocale, useTranslations } from "next-intl";
import { useAdminAdmissionCyclesQuery, useAdminApplicationsQuery } from "@/hooks/queries/use-admin-queries";
import { useAdminFacultiesQuery } from "@/hooks/queries/use-admin-faculties-queries";
import { useAdminReportsQuery } from "@/hooks/queries/use-admin-reports-queries";
import {
  mapBackendApplicationToWorkflowApplication,
  type WorkflowApplication,
} from "@/features/admin/applications/data/applications-workflow.data";
import { ReportsHeader } from "./components/reports-header";
import { AcceptanceRateTile } from "@/features/admin/reports/components/acceptance-rate-tile";
import { ReportsFilterBar, cycleDisplayName, facultyDisplayName } from "./components/reports-filter-bar";
import { ReportsStats } from "./components/reports-stats";
import { ApplicationStatusReport } from "./components/application-status-report";
import { AiAlertsReport } from "./components/ai-alerts-report";
import { FacultyReportTable } from "./components/faculty-report-table";
import { ProgramReportTable } from "./components/program-report-table";
import { buildAdminReportsAnalytics } from "./utils/admin-reports-analytics";

export function AdminReportsPage() {
  const t = useTranslations("common.dataState");
  const scopeT = useTranslations("admin.reports.scope");
  const periodT = useTranslations("admin.reports.period");
  const locale = useLocale();
  const [cycleId, setCycleId] = useState("all");
  const [facultyId, setFacultyId] = useState("all");
  const { data: cycles } = useAdminAdmissionCyclesQuery();
  const { data: faculties } = useAdminFacultiesQuery();
  const filters = {
    ...(cycleId === "all" ? {} : { cycleId }),
    ...(facultyId === "all" ? {} : { facultyId }),
  };
  // The AI figures come from the applications list, so it gets the same filters as the reports.
  const { data: apiApps } = useAdminApplicationsQuery({
    ...(cycleId === "all" ? {} : { cycle_id: cycleId }),
    ...(facultyId === "all" ? {} : { faculty_id: facultyId }),
  });
  const { data: reports, isPending, isError, refetch } = useAdminReportsQuery(
    Object.keys(filters).length ? filters : undefined
  );
  const selectedFaculty = facultyId === "all"
    ? undefined
    : faculties?.find((faculty) => String(faculty.id) === facultyId);
  const facultyLabel = selectedFaculty ? facultyDisplayName(selectedFaculty, locale) : undefined;
  const selectedCycle = cycleId === "all"
    ? undefined
    : ((Array.isArray(cycles) ? cycles : []) as { id: number | string; name?: string; name_ar?: string | null }[]).find(
        (cycle) => String(cycle.id) === cycleId
      );
  const cycleLabel = selectedCycle ? cycleDisplayName(selectedCycle, locale) : undefined;

  const applications: WorkflowApplication[] = useMemo(() => {
    const list = Array.isArray(apiApps) ? apiApps : [];
    return list.map((app) =>
      mapBackendApplicationToWorkflowApplication(app as Record<string, unknown>)
    );
  }, [apiApps]);

  const analytics = useMemo(() => {
    return buildAdminReportsAnalytics(applications, {
      byStatus: reports?.byStatus,
      byFaculty: reports?.byFaculty,
      byProgram: reports?.byProgram,
    });
  }, [applications, reports]);

  const selection = [cycleLabel, facultyLabel].filter(Boolean).join(" · ");
  const allScope = selection ? scopeT("allFiltered", { selection }) : scopeT("all");
  const reportScope = scopeT("report", {
    period: [cycleLabel ? periodT("cycle", { name: cycleLabel }) : periodT("all"), facultyLabel].filter(Boolean).join(" · "),
  });
  // Without the status report the four status counts fall back to the applications list, which has no date range.
  const statusScope = reports?.byStatus ? reportScope : allScope;

  return (
    <>
      <div className="flex flex-col gap-8">
        <ReportsHeader />
        
        <ReportsFilterBar
          cycleId={cycleId}
          onCycleChange={setCycleId}
          facultyId={facultyId}
          onFacultyChange={setFacultyId}
        />
        <AcceptanceRateTile
          audience="admin"
          range={filters}
          cycleLabel={cycleLabel}
          facultyLabel={facultyLabel}
          report={reports?.acceptanceRate}
        />
        
        <DataState
          isLoading={isPending}
          isError={isError}
          data={reports}
          isEmpty={() => false}
          onRetry={() => void refetch()}
          emptyTitle={t("empty")}
          loadingFallback={<DashboardSkeleton />}
        >
          <>
            <ReportsStats analytics={analytics} scopes={{ report: statusScope, all: allScope }} />

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <ApplicationStatusReport data={analytics.statusDistribution} scope={reportScope} />
              <AiAlertsReport data={analytics.aiConfidenceDistribution} scope={allScope} />
            </div>

            <div className="grid grid-cols-1 gap-6">
              <FacultyReportTable data={analytics.facultyDistribution} scope={reportScope} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <ProgramReportTable data={analytics.programDistribution} scope={reportScope} />
            </div>
          </>
        </DataState>
      </div>
    </>
  );
}