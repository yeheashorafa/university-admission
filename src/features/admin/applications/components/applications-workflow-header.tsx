"use client";

import { PageHeader } from "@/components/common/page-header";
import { StatStrip } from "@/components/common/stat-strip";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { Info } from "lucide-react";

import type { WorkflowApplication } from "../data/applications-workflow.data";
import { applicationStatuses } from "@/constants/application-workflow";

type ApplicationsWorkflowHeaderProps = {
  applications?: WorkflowApplication[];
  /** Server-side total across all pages; the other cards count the current page only. */
  total?: number;
  isLoading?: boolean;
};

export function ApplicationsWorkflowHeader({
  applications = [],
  total: serverTotal,
  isLoading = false,
}: ApplicationsWorkflowHeaderProps) {
  const t = useTranslations("admin.applications");

  const stats = useMemo(() => {
    if (isLoading) {
      return {
        total: "...",
        pendingHeadReview: "...",
        rejected: "...",
        cancelled: "...",
      };
    }

    const total = serverTotal ?? applications.length;
    const pendingHeadReview = applications.filter(
      (app) =>
        app.currentStatus === applicationStatuses.headReview ||
        app.currentStatus === "forwarded_to_department_head"
    ).length;
    const rejected = applications.filter(
      (app) =>
        app.currentStatus === "rejected" ||
        app.currentStatus === applicationStatuses.aiRejected ||
        app.currentStatus === applicationStatuses.employeeRejected ||
        app.currentStatus === applicationStatuses.headRejected
    ).length;
    const cancelled = applications.filter(
      (app) =>
        app.currentStatus === "cancelled" ||
        (app.currentStatus as string) === "canceled"
    ).length;

    return {
      total,
      pendingHeadReview,
      rejected,
      cancelled,
    };
  }, [applications, isLoading, serverTotal]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t("title")} description={t("description")} />

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Info className="size-4 shrink-0" />
        <span>{t("currentPageNotice")}</span>
      </p>

      <StatStrip
        stats={[
          // The total comes from the server and covers every page; the others count the rows shown.
          { key: "total", label: t("totalApplications"), value: stats.total },
          { key: "head", label: t("pendingHeadReview"), value: stats.pendingHeadReview, note: t("pageScopedBadge") },
          { key: "rejected", label: t("rejectedApplications"), value: stats.rejected, note: t("pageScopedBadge") },
          { key: "cancelled", label: t("cancelledApplications"), value: stats.cancelled, note: t("pageScopedBadge") },
        ]}
      />
    </div>
  );
}
