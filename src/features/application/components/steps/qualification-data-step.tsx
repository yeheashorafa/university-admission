"use client";

import { useTranslations } from "next-intl";
import { Loader2, AlertTriangle } from "lucide-react";
import type { QualificationData } from "../../types/application-form.types";
import { secondaryRecordOrigin, type SecondarySchoolRecord } from "@/services/student-secondary-school-records.service";
import {
  QUALIFICATION_TYPES,
  DESIRED_STUDY_LEVELS,
  QUALIFICATION_TO_STUDY_LEVELS,
} from "../../constants/qualification.constants";
import { ReadOnlyField } from "../read-only-field";

type QualificationDataStepProps = {
  data: QualificationData;
  onChange: (updated: Partial<QualificationData>) => void;
  /** The student's imported secondary school record, the only source of the academic data. */
  record: SecondarySchoolRecord | null | undefined;
  /** "loading" until the record request answers; "missing" when the student has no record. */
  recordStatus: "loading" | "found" | "missing";
  /** National ID of the account, shown read-only. */
  nationalId?: string;
};

export function QualificationDataStep({
  data,
  onChange,
  record,
  recordStatus,
  nationalId,
}: QualificationDataStepProps) {
  const t = useTranslations("application");

  const allowedStudyLevelIds = QUALIFICATION_TO_STUDY_LEVELS[data.qualification_type]?.allowed || ["bachelor"];
  const allowedStudyLevels = DESIRED_STUDY_LEVELS.filter((l) => allowedStudyLevelIds.includes(l.id));

  const handleQualificationTypeChange = (newType: string) => {
    const mapping = QUALIFICATION_TO_STUDY_LEVELS[newType];
    const allowed = mapping?.allowed || ["bachelor"];
    const desired = allowed.includes(data.desired_study_level)
      ? data.desired_study_level
      : mapping?.default || allowed[0] || "bachelor";
    onChange({ qualification_type: newType, desired_study_level: desired });
  };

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
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-bold text-foreground block">
              {t("steps.qualificationData.qualificationTypeLabel")}
            </label>
            <select
              value={data.qualification_type}
              onChange={(e) => handleQualificationTypeChange(e.target.value)}
              className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm outline-none transition focus:border-primary focus:ring-1 focus:ring-primary"
            >
              {QUALIFICATION_TYPES.map((type) => (
                <option key={type.id} value={type.id}>
                  {t(`steps.qualificationData.qualificationTypes.${type.id}`)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-foreground block">
              {t("steps.qualificationData.studyLevelLabel")}
            </label>
            <select
              value={data.desired_study_level}
              onChange={(e) => onChange({ desired_study_level: e.target.value })}
              className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm outline-none transition focus:border-primary focus:ring-1 focus:ring-primary"
            >
              {allowedStudyLevels.map((level) => (
                <option key={level.id} value={level.id}>
                  {t(`steps.qualificationData.studyLevels.${level.id}`)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-t border-border pt-6 space-y-4">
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
