"use client";

import { useMemo, useState } from "react";
import { TableSkeleton } from "@/components/common/loading/table-skeleton";
import { userRoles } from "@/constants/roles";
import { useTranslations } from "next-intl";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import {
  useAdminApplicationsPageQuery,
  useEmployeeApplicationsPageQuery,
  useHeadApplicationsPageQuery,
} from "@/hooks/queries/use-admin-queries";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { DEFAULT_PAGE_SIZE } from "@/lib/api/pagination";
import { ApplicationsWorkflowHeader } from "./components/applications-workflow-header";
import { ApplicationsWorkflowTable } from "./components/applications-workflow-table";
import {
  mapBackendApplicationToWorkflowApplication,
  type WorkflowApplication,
} from "./data/applications-workflow.data";
import { ErrorState } from "@/components/common/error-state";

export function AdminApplicationsPage() {
  const tStates = useTranslations("admin.states");
  const { role } = useCurrentAuth();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [page, setPage] = useState(1);

  const isEmployee = role === userRoles.admissionEmployee;
  const isHead = role === userRoles.departmentHead;

  const debouncedSearch = useDebouncedValue(search.trim());
  const listParams = {
    page,
    per_page: DEFAULT_PAGE_SIZE,
    search: debouncedSearch || undefined,
    status: status !== "all" ? status : undefined,
  };
  const empQuery = useEmployeeApplicationsPageQuery(listParams);
  const headQuery = useHeadApplicationsPageQuery(listParams);
  const adminQuery = useAdminApplicationsPageQuery(listParams);

  const activeQuery = isEmployee ? empQuery : isHead ? headQuery : adminQuery;
  const rawApps = activeQuery.data?.items;
  const meta = activeQuery.data?.meta;
  const isLoading = activeQuery.isLoading;
  const isError = activeQuery.isError;
  const error = activeQuery.error;

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleStatusChange(value: string) {
    setStatus(value);
    setPage(1);
  }

  const applications: WorkflowApplication[] = useMemo(() => {
    const list = Array.isArray(rawApps) ? rawApps : [];
    const normalized = list.map((app) =>
      mapBackendApplicationToWorkflowApplication(app as Record<string, unknown>)
    );

    if (process.env.NODE_ENV !== "production") {
      console.debug("[applications-debug]", {
        role,
        endpoint: isEmployee ? "employee" : isHead ? "head" : "admin",
        rawCount: Array.isArray(rawApps) ? rawApps.length : 0,
        rawShape: rawApps,
        normalizedCount: normalized.length,
        firstApp: normalized[0] ? {
          id: normalized[0].id,
          applicationNo: normalized[0].applicationNo,
          status: normalized[0].currentStatus,
        } : null,
        filters: { search: debouncedSearch },
        visibleCount: normalized.length
      });
    }

    return normalized;
  }, [rawApps, isEmployee, isHead, debouncedSearch, role]);

  return (
    <>
      <div className="flex flex-col gap-6">
        <ApplicationsWorkflowHeader
          applications={applications}
          total={meta?.total}
          isLoading={isLoading}
        />

        {isLoading ? (
          <TableSkeleton columns={5} rows={6} />
        ) : isError ? (
          <ErrorState
            title={tStates("applications.loadErrorTitle")}
            description={error instanceof Error ? error.message : tStates("applications.loadErrorDescription")}
            onRetry={() => void activeQuery.refetch()}
          />
        ) : (
          <ApplicationsWorkflowTable
            applications={applications}
            search={search}
            onSearchChange={handleSearchChange}
            status={status}
            onStatusChange={handleStatusChange}
            meta={meta}
            onPageChange={setPage}
          />
        )}
      </div>
    </>
  );
}