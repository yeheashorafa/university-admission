"use client";

import { PageHeader } from "@/components/common/page-header";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";

type AdmissionCyclesHeaderProps = {
  onCreateCycle: () => void;
};

export function AdmissionCyclesHeader({
  onCreateCycle,
}: AdmissionCyclesHeaderProps) {
  const t = useTranslations("admin");

  return (
    <PageHeader
      title={t("admissionCycles.title")}
      description={t("admissionCycles.description")}
    >
      <button
        type="button"
        onClick={onCreateCycle}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
      >
        <Plus className="size-5" />
        {t("admissionCycles.newCycle")}
      </button>
    </PageHeader>
  );
}
