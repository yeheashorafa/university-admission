"use client";

import { PageHeader } from "@/components/common/page-header";
import { useTranslations } from "next-intl";
import { userRoles } from "@/constants/roles";

type ManualReviewHeaderProps = {
  totalApplications: number;
  role?: string | null;
};

export function ManualReviewHeader({
  totalApplications,
  role,
}: ManualReviewHeaderProps) {
  const t = useTranslations("admin.manualReview");

  const isDepartmentHead = role === userRoles.departmentHead;

  return (
    <PageHeader
      title={isDepartmentHead ? t("headTitle") : t("employeeTitle")}
      description={isDepartmentHead ? t("headDescription") : t("employeeDescription")}
    >
      <p className="flex items-baseline gap-2 text-sm text-muted-foreground">
        {t("pendingCases")}
        <span className="text-2xl font-bold tabular-nums text-foreground">{totalApplications}</span>
      </p>
    </PageHeader>
  );
}