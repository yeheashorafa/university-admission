"use client";

import { PageHeader } from "@/components/common/page-header";
import { useTranslations } from "next-intl";

export function AdminDashboardHeader() {
  const t = useTranslations("admin");

  return (
    <PageHeader
      title={t("admissionOverview")}
      description={t("admissionOverviewDescription")}
    />
  );
}