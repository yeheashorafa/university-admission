"use client";

import { PageHeader } from "@/components/common/page-header";
import { useTranslations } from "next-intl";

export function ApplicationTypesHeader() {
  const t = useTranslations("admin");

  return (
    <PageHeader
      title={t("applicationTypes.managementTitle")}
      description={t("applicationTypes.managementDescription")}
    />
  );
}
