"use client";

import { useTranslations } from "next-intl";
import { Loader2, AlertTriangle } from "lucide-react";
import type { QualificationData } from "../../types/application-form.types";
import { secondaryRecordOrigin, type SecondarySchoolRecord } from "@/services/student-secondary-school-records.service";
import { ReadOnlyField } from "../read-only-field";

type QualificationDataStepProps = {
  data: QualificationData;
  /** The student's imported secondary school record, the only source of the academic data. */
  record: SecondarySchoolRecord | null | undefined;
  /** "loading" until the record request answers; "missing" when the student has no record. */
  recordStatus: "loading" | "found" | "missing";
  /** National ID of the account, shown read-only. */
  nationalId?: string;
};

export function QualificationDataStep({
  data,
  record,
  recordStatus,
  nationalId,
}: QualificationDataStepProps) {
  const t = useTranslations("application");

  const origin = secondaryRecordOrigin(record);
  const sourceLabel =
    origin === "imported" ? t("steps.qualificationData.fromRecord") : t(`recordOrigin.source.${origin}`);
  const average = record?.average != null ? Number(record.average) : null;

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl font-bold text-foreground">
          {t("steps.qualificationData.heading", { number: 1 })}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">{t("steps.qualificationData.description")}</p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 md:p-8 space-y-6 shadow-sm">
        <div className="space-y-4">
          <div>
            <h4 className="text-base font-bold text-foreground">{t("steps.qualificationData.recordHeading")}</h4>
            <p className="text-xs text-muted-foreground mt-1">{origin === "imported" ? t("steps.qualificationData.recordNote") : t(`recordOrigin.note.${origin}`)}</p>
          </div>

          {recordStatus === "loading" && (
            <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              {t("steps.qualificationData.recordLoading")}
            </div>
          )}

          {recordStatus === "missing" && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-300/60 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-200"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-bold">{t("steps.qualificationData.noRecordTitle")}</p>
                <p>{t("steps.qualificationData.noRecordBody")}</p>
              </div>
            </div>
          )}

          {recordStatus === "found" && (
            <div className="grid gap-6 sm:grid-cols-2">
              <ReadOnlyField
                label={t("steps.qualificationData.yearLabel")}
                value={record?.graduation_year}
                sourceLabel={sourceLabel}
              />
              <ReadOnlyField
                label={t("steps.qualificationData.seatNumberLabel")}
                value={record?.student_school_id}
                sourceLabel={sourceLabel}
                mono
              />
              <ReadOnlyField
                label={t("steps.qualificationData.nationalIdLabel")}
                value={nationalId || data.national_id}
                sourceLabel={t("steps.qualificationData.fromAccount")}
                mono
              />
              <ReadOnlyField
                label={
                  origin === "unconfirmed"
                    ? t("recordOrigin.unconfirmedAverage")
                    : t("steps.qualificationData.approvedAverageLabel")
                }
                value={average !== null && !Number.isNaN(average) ? `${average}%` : null}
                sourceLabel={origin === "imported" ? t("steps.qualificationData.approvedAverageSource") : sourceLabel}
                mono
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
