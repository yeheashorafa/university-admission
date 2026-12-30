"use client";

import { PageHeader } from "@/components/common/page-header";
import { useTranslations } from "next-intl";

export function AdminNotificationsHeader() {
  const t = useTranslations("admin");

  return (
    <PageHeader
      title={t("notifications.title")}
      description={t("notifications.description")}
    />
  );
}