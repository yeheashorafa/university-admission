"use client";

import { useTranslations } from "next-intl";
import { ClipboardCheck } from "lucide-react";

export function SubmittedApplicationSummary() {
  const t = useTranslations("applicationSubmitted");

  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-[0px_8px_30px_rgba(0,77,64,0.06)]">
      <h2 className="mb-6 flex items-center gap-2 text-xl font-bold text-primary">
        <ClipboardCheck className="size-6 text-secondary" />
        {t("summary.title")}
      </h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SummaryBox label={t("summary.applicationNo")} value={t("summary.notAvailable")} highlight />
        <SummaryBox label={t("summary.submittedAt")} value={t("summary.notAvailable")} />
        <SummaryBox label={t("summary.program")} value={t("summary.notAvailable")} />
        <SummaryBox label={t("summary.faculty")} value={t("summary.notAvailable")} />
        <SummaryBox
          label={t("summary.currentStatus")}
          value={t("summary.notAvailable")}
          highlight
        />
      </div>
    </section>
  );
}

type SummaryBoxProps = {
  label: string;
  value: string;
  highlight?: boolean;
};

function SummaryBox({ label, value, highlight }: SummaryBoxProps) {
  return (
    <div className="rounded-xl border border-border bg-muted p-4">
      <p className="mb-1 text-sm text-muted-foreground">{label}</p>

      <p
        className={
          highlight
            ? "text-lg font-bold text-primary"
            : "font-semibold text-foreground"
        }
      >
        {value}
      </p>
    </div>
  );
}