"use client";

import { PageHeader } from "@/components/common/page-header";
import { useTranslations } from "next-intl";

export function ReportsHeader() {
  const t = useTranslations("reports");

  return (
    <PageHeader
      title={t("title")}
      description={t("description")}
    />
  );
}