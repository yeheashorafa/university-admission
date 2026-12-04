/* eslint-disable @next/next/no-img-element */
"use client";

import { useQueries } from "@tanstack/react-query";
import { queryKeys } from "@/constants/query-keys";
import { getProgramById } from "@/services/programs.service";
import { useLocale, useTranslations } from "next-intl";
import { Edit2, AlertTriangle } from "lucide-react";
import type { ApplicationWizardState } from "../../types/application-form.types";
import { getGovernorateName } from "../../data/palestine-addresses.data";

import {
  QUALIFICATION_TYPES,
  DESIRED_STUDY_LEVELS,
} from "../../constants/qualification.constants";

type ReviewStepProps = {
  state: ApplicationWizardState;
  onGoToStep: (stepId: number) => void;
};

export function ReviewStep({ state, onGoToStep }: ReviewStepProps) {
  const locale = useLocale();
  const t = useTranslations("application");
  const commonT = useTranslations("common");
  const documentsT = useTranslations("documents");

  const ids = state.preferences.preferences;
  const programs = useQueries({
    queries: ids.map((id) => ({
      queryKey: queryKeys.programs.details(String(id)),
      queryFn: () => getProgramById(id),
    })),
  });

  const getProgramName = (id: string | number) => {
    const strId = String(id);
    const program =
      programs[ids.findIndex((item) => String(item) === strId)]?.data;
    return (
      (locale === "ar"
        ? program?.name_ar || program?.name_en
        : program?.name_en || program?.name_ar) ?? strId
    );
  };

  const getRelationName = (rel: string) => {
    const key =
      rel === "father" ||
      rel === "mother" ||
      rel === "brother" ||
      rel === "uncle"
        ? rel
        : "other";
    return t(`steps.review.relationships.${key}`);
  };

  const qualificationType = QUALIFICATION_TYPES.find(
    (item) => item.id === state.qualificationData?.qualification_type,
  );
  const qualTypeLabel = qualificationType
    ? t(`steps.qualificationData.qualificationTypes.${qualificationType.id}`)
    : state.qualificationData?.qualification_type || "-";

  const desiredLevel = DESIRED_STUDY_LEVELS.find(
    (item) => item.id === state.qualificationData?.desired_study_level,
  );
  const desiredLevelLabel = desiredLevel
    ? t(`steps.qualificationData.studyLevels.${desiredLevel.id}`)
    : state.qualificationData?.desired_study_level || "-";
  const studyProgram = [
    "scientific",
    "literary",
    "industrial",
    "commercial",
    "sharia",
  ].includes(state.tawjihi.studyProgram)
    ? t(`steps.tawjihiData.branches.${state.tawjihi.studyProgram}`)
    : state.tawjihi.studyProgram;

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl font-bold text-foreground">
          {t("steps.review.heading", { number: 10 })}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          {t("steps.review.description")}
        </p>
      </div>

      <div className="space-y-6">
        {/* Section 1: Qualification Data */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b pb-2">
            <h4 className="font-bold text-primary text-base">
              {t("steps.qualificationData.heading", { number: 1 })}
            </h4>
            <button
              type="button"
              onClick={() => onGoToStep(1)}
              className="text-xs font-bold text-[#265e1b] dark:text-[#8bd63a] flex items-center gap-1 hover:underline"
            >
              <Edit2 className="size-3" />
              {commonT("edit")}
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.qualificationType")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {qualTypeLabel}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.desiredStudyLevel")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {desiredLevelLabel}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.qualificationYear")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.qualificationData?.qualification_year || "-"}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {state.qualificationData?.verification_method === "seat_number"
                  ? t("steps.qualificationData.seatNumberLabel")
                  : t("steps.qualificationData.nationalIdLabel")}
              </span>
              <span className="font-bold text-foreground mt-1 block font-mono">
                {state.qualificationData?.verification_method === "seat_number"
                  ? state.qualificationData?.seat_number || "-"
                  : state.qualificationData?.national_id || "-"}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {state.qualificationData?.result_check_method === "percentage"
                  ? t("steps.qualificationData.percentageMethod")
                  : t("steps.qualificationData.totalScoreMethod")}
              </span>
              <span className="font-bold text-foreground mt-1 block text-primary font-mono">
                {state.qualificationData?.result_check_method === "percentage"
                  ? state.qualificationData?.tawjihi_percentage !== undefined
                    ? `${state.qualificationData.tawjihi_percentage}%`
                    : "-"
                  : state.qualificationData?.tawjihi_total_score || "-"}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.ministryVerificationStatus")}
              </span>
              <span className="font-bold text-amber-600 dark:text-amber-400 mt-1 block text-xs">
                {t(
                  state.qualificationData?.isQualificationVerified
                    ? "verificationStatus.verified"
                    : state.qualificationData?.verificationSource === "manual"
                      ? "verificationStatus.manual"
                      : "verificationStatus.notAvailable",
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Section 2: Admission Type */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <h4 className="font-bold text-primary text-base">
              {t("steps.review.admissionTypeHeading", { number: 2 })}
            </h4>
            <button
              type="button"
              onClick={() => onGoToStep(2)}
              className="text-xs font-bold text-[#265e1b] dark:text-[#8bd63a] flex items-center gap-1 hover:underline"
            >
              <Edit2 className="size-3" />
              {commonT("edit")}
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.studyDegree")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.admissionType.admissionType === "bachelor"
                  ? t("steps.admissionType.degrees.bachelor.title")
                  : state.admissionType.admissionType === "diploma"
                    ? t("steps.admissionType.degrees.diploma.title")
                    : t("steps.admissionType.degrees.bridging.title")}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.studentType")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.admissionType.studentType === "local"
                  ? t("steps.review.studentTypes.local")
                  : t("steps.review.studentTypes.international")}
              </span>
            </div>
          </div>
        </div>

        {/* Section 3: Tawjihi Data */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <h4 className="font-bold text-primary text-base">
              {t("steps.review.tawjihiHeading", { number: 3 })}
            </h4>
            <button
              type="button"
              onClick={() => onGoToStep(3)}
              className="text-xs font-bold text-[#265e1b] dark:text-[#8bd63a] flex items-center gap-1 hover:underline"
            >
              <Edit2 className="size-3" />
              {commonT("edit")}
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.branch")}
              </span>
              <span className="font-bold text-foreground mt-1 block capitalize">
                {studyProgram}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.graduationYear")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.tawjihi.studyYear}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.qualificationData.seatNumberLabel")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.tawjihi.seatNumber}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.tawjihiData.totalMarksLabel")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.tawjihi.totalMarks}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.percentage")}
              </span>
              <span className="font-bold text-foreground mt-1 block text-primary">
                {state.tawjihi.percentage}%
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.nationalId")}
              </span>
              <span className="font-bold text-foreground mt-1 block font-mono">
                {state.tawjihi.nationalId}
              </span>
            </div>
          </div>
        </div>

        {/* Section 4: Basic Personal Data */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <h4 className="font-bold text-primary text-base">
              {t("steps.review.basicDataHeading", { number: 4 })}
            </h4>
            <button
              type="button"
              onClick={() => onGoToStep(4)}
              className="text-xs font-bold text-[#265e1b] dark:text-[#8bd63a] flex items-center gap-1 hover:underline"
            >
              <Edit2 className="size-3" />
              {commonT("edit")}
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.birthPlaceAndDate")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.basicData.birthPlace} ({state.basicData.birthCountry}) -{" "}
                {state.basicData.birthDate}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.fullNameEnglish")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.basicData.firstNameEn} {state.basicData.fatherNameEn}{" "}
                {state.basicData.grandfatherNameEn} {state.basicData.lastNameEn}
              </span>
            </div>
          </div>
        </div>

        {/* Section 5: Guardian Data */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <h4 className="font-bold text-primary text-base">
              {t("steps.review.guardianHeading", { number: 5 })}
            </h4>
            <button
              type="button"
              onClick={() => onGoToStep(5)}
              className="text-xs font-bold text-[#265e1b] dark:text-[#8bd63a] flex items-center gap-1 hover:underline"
            >
              <Edit2 className="size-3" />
              {commonT("edit")}
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.guardianAndRelation")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.guardian.guardianName} (
                {getRelationName(state.guardian.guardianRelationship)})
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.guardianData.nationalIdLabel")}
              </span>
              <span className="font-bold text-foreground mt-1 block font-mono">
                {state.guardian.guardianNationalId}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.guardianMobile")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.guardian.guardianPhone}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.occupationAndWorkplace")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.guardian.guardianJob} -{" "}
                {state.guardian.guardianWorkplace}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.fatherStatusAndWork")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.guardian.fatherStatus === "alive"
                  ? t("steps.review.alive")
                  : t("steps.review.deceased")}{" "}
                /{" "}
                {state.guardian.fatherWorks === "yes"
                  ? t("steps.review.works")
                  : t("steps.review.doesNotWork")}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.motherWork")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.guardian.motherWorks === "yes"
                  ? t("steps.review.works")
                  : t("steps.review.doesNotWork")}
              </span>
            </div>
          </div>
        </div>

        {/* Section 6: Address & Contact */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <h4 className="font-bold text-primary text-base">
              {t("steps.review.contactHeading", { number: 6 })}
            </h4>
            <button
              type="button"
              onClick={() => onGoToStep(6)}
              className="text-xs font-bold text-[#265e1b] dark:text-[#8bd63a] flex items-center gap-1 hover:underline"
            >
              <Edit2 className="size-3" />
              {commonT("edit")}
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.detailedAddress")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {getGovernorateName(state.contact.governorate, locale)} /{" "}
                {state.contact.city} / {state.contact.neighborhood}{" "}
                {state.contact.street && `- ${state.contact.street}`}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                {t("steps.review.emailAndMobile")}
              </span>
              <span className="font-bold text-foreground mt-1 block">
                {state.contact.email} / {state.contact.mobile}
              </span>
            </div>
          </div>
        </div>

        {/* Section 7: Preferences */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <h4 className="font-bold text-primary text-base">
              {t("steps.review.preferencesHeading", { number: 7 })}
            </h4>
            <button
              type="button"
              onClick={() => onGoToStep(7)}
              className="text-xs font-bold text-[#265e1b] dark:text-[#8bd63a] flex items-center gap-1 hover:underline"
            >
              <Edit2 className="size-3" />
              {commonT("edit")}
            </button>
          </div>
          {state.preferences.preferences.length === 0 ? (
            <p className="text-sm text-red-500 font-bold">
              {t("steps.review.noPreferenceSelected")}
            </p>
          ) : (
            <div className="space-y-2 text-sm">
              {state.preferences.preferences.map((pId, idx) => (
                <div
                  key={pId}
                  className="flex items-center gap-3"
                >
                  <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xs">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-foreground">
                    {getProgramName(String(pId))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 8 & 9: Photo & Documents */}
        <div className="grid gap-6 sm:grid-cols-2">
          {/* Photo */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="font-bold text-primary text-base">
                {t("steps.review.photoHeading", { number: 8 })}
              </h4>
              <button
                type="button"
                onClick={() => onGoToStep(8)}
                className="text-xs font-bold text-[#265e1b] dark:text-[#8bd63a] flex items-center gap-1 hover:underline"
              >
                <Edit2 className="size-3" />
                {commonT("edit")}
              </button>
            </div>
            <div className="flex items-center gap-4">
              {state.photo.photoUrl ? (
                <>
                  <img
                    src={state.photo.photoUrl}
                    alt="Student Photo"
                    className="size-16 rounded-full object-cover border"
                  />
                  <span className="text-sm text-green-700 font-bold">
                    {t("steps.review.photoUploaded")}
                  </span>
                </>
              ) : (
                <span className="text-sm text-red-500 font-bold flex items-center gap-1">
                  <AlertTriangle className="size-4 shrink-0" />
                  {t("steps.review.noPhotoUploaded")}
                </span>
              )}
            </div>
          </div>

          {/* Documents */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="font-bold text-primary text-base">
                {t("steps.review.documentsHeading", { number: 9 })}
              </h4>
              <button
                type="button"
                onClick={() => onGoToStep(9)}
                className="text-xs font-bold text-[#265e1b] dark:text-[#8bd63a] flex items-center gap-1 hover:underline"
              >
                <Edit2 className="size-3" />
                {commonT("edit")}
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {state.documents.documents.map((doc) => (
                <div
                  key={doc.documentTypeId}
                  className="flex items-center justify-between"
                >
                  <span className="font-bold text-muted-foreground">
                    {doc.fileName ||
                      t("steps.review.documentFallback", {
                        id: doc.documentTypeId,
                      })}
                  </span>
                  {doc.uploaded ? (
                    <span className="text-green-700 font-bold">
                      {t("steps.documents.uploaded")}
                    </span>
                  ) : doc.pledge ? (
                    <span className="text-yellow-700 font-bold">
                      {t("steps.review.pledged")}
                    </span>
                  ) : (
                    <span className="text-red-500 font-bold">
                      {documentsT("required")}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
