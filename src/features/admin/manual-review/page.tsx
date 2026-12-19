"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import { userRoles } from "@/constants/roles";
import {
  useEmployeeApplicationsQuery,
  useHeadApplicationsQuery,
  useAdminApplicationsQuery,
} from "@/hooks/queries/use-admin-queries";
import { ManualReviewHeader } from "./components/manual-review-header";
import { ManualReviewWorkflowQueue, type ManualReviewApplication } from "./components/manual-review-workflow-queue";
import {
  mapBackendApplicationToWorkflowApplication,
} from "../applications/data/applications-workflow.data";

import { ErrorState } from "@/components/common/error-state";

export function AdminManualReviewPage() {
  const tStates = useTranslations("admin.states");
  const { role } = useCurrentAuth();
  const [search, setSearch] = useState("");

  const isHead = role === userRoles.departmentHead;
  const isEmployee = role === userRoles.admissionEmployee;

  // The filter exists for the admission employee: the backend returns only applications whose data is unconfirmed.
  const [unconfirmedOnly, setUnconfirmedOnly] = useState(false);
  const empQuery = useEmployeeApplicationsQuery(unconfirmedOnly ? { unconfirmed_secondary_record: 1 } : undefined);
  const headQuery = useHeadApplicationsQuery();
  const adminQuery = useAdminApplicationsQuery();

  const activeQuery = isHead ? headQuery : isEmployee ? empQuery : adminQuery;
  const rawApplications = activeQuery.data;
  const isLoading = activeQuery.isLoading;
  const isError = activeQuery.isError;
  const error = activeQuery.error;

  const reviewApplications = useMemo<ManualReviewApplication[]>(() => {
    const list = Array.isArray(rawApplications) ? rawApplications : [];

    return list
      .filter((app) => {
        const st = String(app.status || "").toLowerCase();
        // Exclude terminal / non-reviewable statuses
        if (["accepted", "rejected", "cancelled", "draft"].includes(st)) {
          return false;
        }

        if (isHead) {
          return st === "forwarded_to_department_head";
        }
        if (isEmployee) {
          return st === "under_review" || st === "submitted";
        }

        return st === "under_review" || st === "forwarded_to_department_head" || st === "submitted";
      })
      .map((app) => {
        const raw = app as Record<string, unknown>;
        const program = (raw.program ?? raw.selected_program ?? raw.selectedProgram) as
          | { name_ar?: string; name_en?: string }
          | string
          | null
          | undefined;
        const names = program && typeof program === "object" ? program : undefined;

        return {
          ...mapBackendApplicationToWorkflowApplication(raw),
          programNames: { ar: names?.name_ar || undefined, en: names?.name_en || undefined },
        };
      });
  }, [rawApplications, isHead, isEmployee]);

  return (
    <>
      <div className="flex flex-col gap-6">
        <ManualReviewHeader
          totalApplications={reviewApplications.length}
          role={role}
        />

        {isLoading ? (
          <div className="rounded-[28px] border border-border bg-card p-12 text-center text-muted-foreground">
            {tStates("manualReview.loading")}
          </div>
        ) : isError ? (
          <ErrorState
            title={tStates("manualReview.loadErrorTitle")}
            description={error instanceof Error ? error.message : tStates("manualReview.loadErrorDescription")}
            onRetry={() => void activeQuery.refetch()}
          />
        ) : (
          <ManualReviewWorkflowQueue
            applications={reviewApplications}
            search={search}
            onSearchChange={setSearch}
            unconfirmedOnly={unconfirmedOnly}
            onUnconfirmedOnlyChange={isEmployee ? setUnconfirmedOnly : undefined}
          />
        )}
      </div>
    </>
  );
}
