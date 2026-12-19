"use client";

import { useLocale, useTranslations } from "next-intl";
import type { TawjihiData } from "../../types/application-form.types";
import { secondaryRecordOrigin, type SecondarySchoolRecord } from "@/services/student-secondary-school-records.service";
import { ReadOnlyField } from "../read-only-field";

type TawjihiDataStepProps = {
  data: TawjihiData;
  /** The imported secondary school record: the single source of this step. */
  record: SecondarySchoolRecord | null | undefined;
};

/**
 * Everything here comes from the imported secondary school record and the account,
 * so nothing is typed again: the student only reviews it.
 */
export function TawjihiDataStep({ data, record }: TawjihiDataStepProps) {
  const t = useTranslations("application");
  const locale = useLocale();
  const origin = secondaryRecordOrigin(record);
  const recordSource =
    origin === "imported" ? t("steps.qualificationData.fromRecord") : t(`recordOrigin.source.${origin}`);
  const accountSource = t("steps.qualificationData.fromAccount");

  const branchName =
    (locale === "ar" ? record?.branch?.name_ar : record?.branch?.name_en) ||
    record?.branch?.name ||
    data.studyProgram;
  const average = record?.average != null ? Number(record.average) : null;
  const fullNameAr = [data.firstNameAr, data.fatherNameAr, data.grandfatherNameAr, data.familyNameAr]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl font-bold text-foreground">
          {t("steps.tawjihiData.heading", { number: 2 })}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">{t("steps.tawjihiData.description")}</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <ReadOnlyField
          label={t("steps.tawjihiData.certificateLabel")}
          value={t("steps.tawjihiData.certificates.tawjihi")}
          sourceLabel={recordSource}
        />
        <ReadOnlyField
          label={t("steps.tawjihiData.branchLabel")}
          value={branchName}
          sourceLabel={recordSource}
        />
        <ReadOnlyField
          label={t("steps.tawjihiData.graduationYearLabel")}
          value={record?.graduation_year ?? data.studyYear}
          sourceLabel={recordSource}
        />
        <ReadOnlyField
          label={t("steps.tawjihiData.seatNumberLabel")}
          value={record?.student_school_id ?? data.seatNumber}
          sourceLabel={recordSource}
          mono
        />
        <ReadOnlyField
          label={t("steps.tawjihiData.percentageLabel")}
          value={average !== null && !Number.isNaN(average) ? `${average}%` : data.percentage ? `${data.percentage}%` : null}
          sourceLabel={origin === "imported" ? t("steps.qualificationData.approvedAverageSource") : recordSource}
          mono
        />
        <ReadOnlyField
          label={t("steps.tawjihiData.nationalIdLabel")}
          value={data.nationalId}
          sourceLabel={accountSource}
          mono
        />
        <ReadOnlyField
          className="sm:col-span-2"
          label={t("steps.tawjihiData.fullNameArLabel")}
          value={fullNameAr}
          sourceLabel={accountSource}
        />
      </div>
    </div>
  );
}
