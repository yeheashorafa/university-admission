"use client";

import { useMemo, useState } from "react";
import { AlertCircle } from "lucide-react";
import { TableSkeleton } from "@/components/common/loading/table-skeleton";
import { AdminLayout } from "@/components/layouts/admin-layout";
import { routes } from "@/constants/routes";
import { userRoles } from "@/constants/roles";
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

export function AdminApplicationsPage() {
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
    <AdminLayout activePath={routes.adminApplications}>
      <div className="flex flex-col gap-6">
        <ApplicationsWorkflowHeader
          applications={applications}
          total={meta?.total}
          isLoading={isLoading}
        />

        {isLoading ? (
          <TableSkeleton columns={5} rows={6} />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 p-12 text-center text-destructive">
            <AlertCircle className="size-10" />
            <h3 className="text-lg font-bold">تعذر تحميل طلبات الالتحاق</h3>
            <p className="text-sm text-muted-foreground max-w-md">
              {error instanceof Error ? error.message : "حدث خطأ أثناء استرجاع الطلبات من الخادم."}
            </p>
            <button
              type="button"
              onClick={() => activeQuery.refetch()}
              className="mt-2 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
            >
              إعادة المحاولة
            </button>
          </div>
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
    </AdminLayout>
  );
}