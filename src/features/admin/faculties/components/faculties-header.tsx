"use client";

import { PageHeader } from "@/components/common/page-header";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";

type FacultiesHeaderProps = {
  onAddFaculty: () => void;
};

export function FacultiesHeader({ onAddFaculty }: FacultiesHeaderProps) {
  const t = useTranslations("admin");

  return (
    <PageHeader
      title={t("faculties.managementTitle")}
      description={t("faculties.managementDescription")}
    >
      <button
        type="button"
        onClick={onAddFaculty}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
      >
        <Plus className="size-5" />
        {t("faculties.add")}
      </button>
    </PageHeader>
  );
}
