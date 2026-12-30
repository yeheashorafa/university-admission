"use client";

import { Bot } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { useTranslations } from "next-intl";

export function DocumentVerificationHeader() {
  const t = useTranslations("admin");

  return (
    <PageHeader
      title={t("documentVerification.title")}
      description={t("documentVerification.description")}
    >
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Bot className="size-5 shrink-0 text-accent-foreground" />
        {t("documentVerification.aiNote")}
      </p>
    </PageHeader>
  );
}