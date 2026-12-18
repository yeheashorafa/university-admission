"use client";

import { useLocale, useTranslations } from "next-intl";
import { GraduationCap } from "lucide-react";
import { useMySecondarySchoolRecordQuery } from "@/hooks/queries/use-student-secondary-school-records";

export function AcademicSummaryCard() {
  const messagesT = useTranslations();
  const t = useTranslations("profile");

  const locale = useLocale();
  const { data: record } = useMySecondarySchoolRecordQuery();
  const notAvailable = messagesT("profile.academicSummaryCard.div2");
  const branchName = (locale === "ar" ? record?.branch?.name_ar : record?.branch?.name_en) ?? record?.branch?.name;

  return (
    <section className="rounded-xl border border-border bg-card p-6 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]">
      <h2 className="mb-5 flex items-center gap-2 text-xl font-bold text-primary">
        <GraduationCap className="size-6 text-secondary" />
        {t("academicSummary")}
      </h2>

      <div className="space-y-4">
        <InfoRow
          label={t("highSchoolAverage")}
          value={record?.average != null ? `${Number(record.average)}%` : notAvailable}
          strong
        />
        <InfoRow
          label={t("academicBranch")}
          value={branchName || notAvailable}
        />
        <InfoRow
          label={t("graduationYear")}
          value={record?.graduation_year != null ? String(record.graduation_year) : notAvailable}
        />
      </div>
    </section>
  );
}

type InfoRowProps = {
  label: string;
  value: string;
  strong?: boolean;
};

function InfoRow({ label, value, strong }: InfoRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border pb-3 last:border-b-0 last:pb-0">
      <span className="text-sm text-muted-foreground">{label}</span>

      <span
        className={
          strong
            ? "text-lg font-bold text-primary"
            : "font-semibold text-foreground"
        }
      >
        {value}
      </span>
    </div>
  );
}