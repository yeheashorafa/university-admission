"use client";

import { useMemo, useState } from "react";
import { DataState } from "@/components/common/data-state";
import { DashboardSkeleton } from "@/components/common/loading/dashboard-skeleton";
import { useTranslations } from "next-intl";
import { useAdminApplicationsQuery } from "@/hooks/queries/use-admin-queries";
import { useAdminReportsQuery } from "@/hooks/queries/use-admin-reports-queries";
import {
  mapBackendApplicationToWorkflowApplication,
  type WorkflowApplication,
} from "@/features/admin/applications/data/applications-workflow.data";
import { ReportsHeader } from "./components/reports-header";
import { AcceptanceRateTile } from "@/features/admin/reports/components/acceptance-rate-tile";
import { ReportsFilterBar } from "./components/reports-filter-bar";
import { ReportsStats } from "./components/reports-stats";
import { ApplicationStatusReport } from "./components/application-status-report";
import { AiAlertsReport } from "./components/ai-alerts-report";
import { FacultyReportTable } from "./components/faculty-report-table";
import { ProgramReportTable } from "./components/program-report-table";
import { reportPeriod } from "@/services/admin-reports.service";
import { buildAdminReportsAnalytics } from "./utils/admin-reports-analytics";

export function AdminReportsPage() {
  const [range, setRange] = useState<{ from?: string; to?: string }>({});

  const { data: apiApps } = useAdminApplicationsQuery();
  const t = useTranslations("common.dataState");
  const scopeT = useTranslations("admin.reports.scope");
  const periodT = useTranslations("admin.reports.period");
  const { data: reports, isPending, isError, refetch } = useAdminReportsQuery(range);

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

  const period = reportPeriod(range);
  const allScope = scopeT("all");
  const reportScope = scopeT("report", { period: periodT(period.key, period.values) });
  // Without the status report the four status counts fall back to the applications list, which has no date range.
  const statusScope = reports?.byStatus ? reportScope : allScope;

  return (
    <>
      <div className="flex flex-col gap-8">
        <ReportsHeader />
        
        <ReportsFilterBar onApply={setRange} />
        <AcceptanceRateTile audience="admin" range={range} report={reports?.acceptanceRate} />
        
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