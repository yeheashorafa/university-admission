"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Info, RotateCcw, CheckCircle2 } from "lucide-react";
import type { QualificationData } from "../../types/application-form.types";
import { applyVerificationMethod } from "../../utils/qualification-identity";
import {
  QUALIFICATION_TYPES,
  DESIRED_STUDY_LEVELS,
  QUALIFICATION_TO_STUDY_LEVELS,
} from "../../constants/qualification.constants";

type QualificationDataStepProps = {
  data: QualificationData;
  onChange: (updated: Partial<QualificationData>) => void;
  onConfirm: () => void;
  onReset: () => void;
};

export function QualificationDataStep({
  data,
  onChange,
  onConfirm,
  onReset,
}: QualificationDataStepProps) {
  const t = useTranslations("application");
  const profileT = useTranslations("profile");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isLocked = Boolean(data.lockedQualificationFields);

  const years = Array.from({ length: 25 }, (_, i) => String(2026 - i));

  // Determine allowed study levels based on qualification_type
  const allowedStudyLevelIds = QUALIFICATION_TO_STUDY_LEVELS[
    data.qualification_type
  ]?.allowed || ["bachelor"];
  const allowedStudyLevels = DESIRED_STUDY_LEVELS.filter((l) =>
    allowedStudyLevelIds.includes(l.id),
  );

  const handleQualificationTypeChange = (newType: string) => {
    const mapping = QUALIFICATION_TO_STUDY_LEVELS[newType];
    const allowed = mapping?.allowed || ["bachelor"];
    let newDesiredLevel = data.desired_study_level;

    if (!allowed.includes(newDesiredLevel)) {
      newDesiredLevel = mapping?.default || allowed[0] || "bachelor";
    }

    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.qualification_type;
      delete copy.desired_study_level;
      return copy;
    });

    onChange({
      qualification_type: newType,
      desired_study_level: newDesiredLevel,
    });
  };

  const handleVerificationMethodChange = (
    method: "seat_number" | "national_id",
  ) => {
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.verification_method;
      delete copy.identifier;
      return copy;
    });

    onChange(applyVerificationMethod(data, method));
  };

  const handleResultCheckMethodChange = (
    method: "percentage" | "total_score",
  ) => {
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.result_check_method;
      delete copy.result_value;
      return copy;
    });

    if (method === "total_score") {
      onChange({
        result_check_method: method,
        tawjihi_percentage: undefined,
      });
    } else {
      onChange({
        result_check_method: method,
        tawjihi_total_score: undefined,
      });
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!data.qualification_type) {
      newErrors.qualification_type = t(
        "steps.qualificationData.errors.qualificationTypeRequired",
      );
    }

    if (!data.desired_study_level) {
      newErrors.desired_study_level = t(
        "steps.qualificationData.errors.studyLevelRequired",
      );
    }

    if (!data.qualification_year) {
      newErrors.qualification_year = t(
        "steps.qualificationData.errors.yearRequired",
      );
    }

    if (!data.verification_method) {
      newErrors.verification_method = t(
        "steps.qualificationData.errors.verificationMethodRequired",
      );
    }

    if (data.verification_method === "seat_number") {
      if (!data.seat_number || !data.seat_number.trim()) {
        newErrors.identifier = t(
          "steps.qualificationData.errors.seatNumberRequired",
        );
      }
    } else if (data.verification_method === "national_id") {
      if (!data.national_id || !data.national_id.trim()) {
        newErrors.identifier = t(
            "steps.qualificationData.errors.nationalIdRequired",
        );
      } else if (data.national_id.trim().length > 20) {
        newErrors.identifier = t("steps.qualificationData.errors.nationalIdMaxLength", { max: 20 });
      }
    }

    if (!data.result_check_method) {
      newErrors.result_check_method = t(
        "steps.qualificationData.errors.resultCheckMethodRequired",
      );
    }

    if (data.result_check_method === "percentage") {
      if (
        data.tawjihi_percentage === undefined ||
        isNaN(data.tawjihi_percentage)
      ) {
        newErrors.result_value = t(
          "steps.qualificationData.errors.percentageRequired",
        );
      } else if (data.tawjihi_percentage < 0 || data.tawjihi_percentage > 100) {
        newErrors.result_value = t("steps.qualificationData.errors.percentageRange", { min: 0, max: 100 });
      }
    } else if (data.result_check_method === "total_score") {
      if (
        data.tawjihi_total_score === undefined ||
        isNaN(data.tawjihi_total_score)
      ) {
        newErrors.result_value = t(
          "steps.qualificationData.errors.totalScoreRequired",
        );
      } else if (data.tawjihi_total_score <= 0) {
        newErrors.result_value = t(
          "steps.qualificationData.errors.totalScorePositive",
        );
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleConfirmClick = () => {
    if (validate()) {
      onConfirm();
    }
  };

  const handleResetClick = () => {
    setErrors({});
    onReset();
  };

  return (
    <div className="space-y-8">
      {/* Header & Title */}
      <div>
        <h3 className="text-xl font-bold text-foreground">
          {t("steps.qualificationData.heading", { number: 1 })}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          {t("steps.qualificationData.description")}
        </p>
      </div>

      {/* Integration Note */}
      {data.verificationSource === "pending_backend_api" && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900/50 p-4 text-xs font-semibold text-amber-800 dark:text-amber-300 shadow-sm">
          <Info className="size-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <span>{t("steps.qualificationData.integrationNotice")}</span>
        </div>
      )}

      {/* Main Fields Form Card */}
      <div className="rounded-2xl border border-border bg-card p-6 md:p-8 space-y-6 shadow-sm">
        <div className="grid gap-6 sm:grid-cols-2">
          {/* A. Qualification Type */}
          <div className="space-y-2 sm:col-span-2 md:col-span-1">
            <label className="text-sm font-bold text-foreground block">
              {t("steps.qualificationData.qualificationTypeLabel")}
            </label>
            <select
              value={data.qualification_type}
              disabled={isLocked}
              onChange={(e) => handleQualificationTypeChange(e.target.value)}
              className={`w-full h-11 rounded-xl border bg-card px-3 text-sm outline-none transition focus:ring-1 ${
                errors.qualification_type
                  ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                  : "border-input focus:border-primary focus:ring-primary"
              }`}
            >
              {QUALIFICATION_TYPES.map((qualificationType) => (
                <option key={qualificationType.id} value={qualificationType.id}>
                  {t(`steps.qualificationData.qualificationTypes.${qualificationType.id}`)}
                </option>
              ))}
            </select>
            {errors.qualification_type && (
              <p className="text-xs text-red-500 font-medium mt-1">
                {errors.qualification_type}
              </p>
            )}
          </div>

          {/* B. Desired Study Level */}
          <div className="space-y-2 sm:col-span-2 md:col-span-1">
            <label className="text-sm font-bold text-foreground block">
              {t("steps.qualificationData.studyLevelLabel")}
            </label>
            <select
              value={data.desired_study_level}
              disabled={isLocked}
              onChange={(e) => {
                setErrors((prev) => {
                  const copy = { ...prev };
                  delete copy.desired_study_level;
                  return copy;
                });
                onChange({ desired_study_level: e.target.value });
              }}
              className={`w-full h-11 rounded-xl border bg-card px-3 text-sm outline-none transition focus:ring-1 ${
                errors.desired_study_level
                  ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                  : "border-input focus:border-primary focus:ring-primary"
              }`}
            >
              {allowedStudyLevels.map((l) => (
                <option
                  key={l.id}
                  value={l.id}
                >
                  {t(`steps.qualificationData.studyLevels.${l.id}`)}
                </option>
              ))}
            </select>
            {errors.desired_study_level && (
              <p className="text-xs text-red-500 font-medium mt-1">
                {errors.desired_study_level}
              </p>
            )}
          </div>

          {/* C. Qualification Year */}
          <div className="space-y-2 sm:col-span-2 md:col-span-1">
            <label className="text-sm font-bold text-foreground block">
              {t("steps.qualificationData.yearLabel")}
            </label>
            <select
              value={data.qualification_year}
              disabled={isLocked}
              onChange={(e) => {
                setErrors((prev) => {
                  const copy = { ...prev };
                  delete copy.qualification_year;
                  return copy;
                });
                onChange({ qualification_year: e.target.value });
              }}
              className={`w-full h-11 rounded-xl border bg-card px-3 text-sm outline-none transition focus:ring-1 ${
                errors.qualification_year
                  ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                  : "border-input focus:border-primary focus:ring-primary"
              }`}
            >
              <option value="">{profileT("selectYear")}</option>
              {years.map((y) => (
                <option
                  key={y}
                  value={y}
                >
                  {y}
                </option>
              ))}
            </select>
            {errors.qualification_year && (
              <p className="text-xs text-red-500 font-medium mt-1">
                {errors.qualification_year}
              </p>
            )}
          </div>

          {/* D. Verification Method Radios */}
          <div className="space-y-2 sm:col-span-2 md:col-span-1">
            <label className="text-sm font-bold text-foreground block">
              {t("steps.qualificationData.verificationMethodLabel")}
            </label>
            <div className="flex items-center gap-6 h-11 px-1">
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold">
                <input
                  type="radio"
                  name="verification_method"
                  value="seat_number"
                  checked={data.verification_method === "seat_number"}
                  disabled={isLocked}
                  onChange={() => handleVerificationMethodChange("seat_number")}
                  className="size-4 text-primary focus:ring-primary accent-primary"
                />
                <span>{profileT("seatNumber")}</span>
                <input
                  type="radio"
                  name="verification_method"
                  value="national_id"
                  checked={data.verification_method === "national_id"}
                  disabled={isLocked}
                  onChange={() => handleVerificationMethodChange("national_id")}
                  className="size-4 text-primary focus:ring-primary accent-primary"
                />
                <span>{profileT("nationalId")}</span>
              </label>
            </div>
            {errors.verification_method && (
              <p className="text-xs text-red-500 font-medium mt-1">
                {errors.verification_method}
              </p>
            )}
          </div>

          {/* E. Dynamic Identifier Input */}
          <div className="space-y-2 sm:col-span-2">
            <label className="text-sm font-bold text-foreground block">
              {data.verification_method === "seat_number"
                ? t("steps.qualificationData.seatNumberLabel")
                : t("steps.qualificationData.nationalIdLabel")}
            </label>
            <input
              type="text"
              disabled={
                isLocked ||
                (data.verification_method === "national_id" &&
                  data.isNationalIdReadOnly)
              }
              value={
                data.verification_method === "seat_number"
                  ? data.seat_number || ""
                  : data.national_id || ""
              }
              onChange={(e) => {
                setErrors((prev) => {
                  const copy = { ...prev };
                  delete copy.identifier;
                  return copy;
                });
                if (data.verification_method === "seat_number") {
                  onChange({ seat_number: e.target.value.replace(/\D/g, "") });
                } else {
                  onChange({
                    national_id: e.target.value.replace(/\D/g, "").slice(0, 20),
                  });
                }
              }}
              placeholder={
                data.verification_method === "seat_number"
                  ? t("steps.qualificationData.seatNumberPlaceholder")
                  : t("steps.qualificationData.nationalIdPlaceholder")
              }
              maxLength={20}
              className={`w-full h-11 rounded-xl border bg-card px-3 text-sm outline-none transition focus:ring-1 ${
                errors.identifier
                  ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                  : "border-input focus:border-primary focus:ring-primary"
              }`}
            />
            {errors.identifier && (
              <p className="text-xs text-red-500 font-medium mt-1">
                {errors.identifier}
              </p>
            )}
            {data.verification_method === "national_id" &&
              data.isNationalIdReadOnly &&
              data.national_id && (
                <p className="text-xs text-muted-foreground mt-1">
                  {t("nationalIdFromProfile")}
                </p>
              )}
          </div>

          {/* F. Result Check Method Radios */}
          <div className="space-y-2 sm:col-span-2 md:col-span-1">
            <label className="text-sm font-bold text-foreground block">
              {t("steps.qualificationData.resultCheckMethodLabel")}
            </label>
            <div className="flex items-center gap-6 h-11 px-1">
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold">
                <input
                  type="radio"
                  name="result_check_method"
                  value="percentage"
                  checked={data.result_check_method === "percentage"}
                  disabled={isLocked}
                  onChange={() => handleResultCheckMethodChange("percentage")}
                  className="size-4 text-primary focus:ring-primary accent-primary"
                />
                <span>{t("steps.qualificationData.percentageMethod")}</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold">
                <input
                  type="radio"
                  name="result_check_method"
                  value="total_score"
                  checked={data.result_check_method === "total_score"}
                  disabled={isLocked}
                  onChange={() => handleResultCheckMethodChange("total_score")}
                  className="size-4 text-primary focus:ring-primary accent-primary"
                />
                <span>{t("steps.qualificationData.totalScoreMethod")}</span>
              </label>
            </div>
            {errors.result_check_method && (
              <p className="text-xs text-red-500 font-medium mt-1">
                {errors.result_check_method}
              </p>
            )}
          </div>

          {/* G. Dynamic Result Input */}
          <div className="space-y-2 sm:col-span-2 md:col-span-1">
            <label className="text-sm font-bold text-foreground block">
              {data.result_check_method === "percentage"
                ? t("steps.qualificationData.percentageLabel")
                : t("steps.qualificationData.totalScoreLabel")}
            </label>
            <input
              type="text"
              disabled={isLocked}
              value={
                data.result_check_method === "percentage"
                  ? data.tawjihi_percentage !== undefined
                    ? String(data.tawjihi_percentage)
                    : ""
                  : data.tawjihi_total_score !== undefined
                    ? String(data.tawjihi_total_score)
                    : ""
              }
              onChange={(e) => {
                setErrors((prev) => {
                  const copy = { ...prev };
                  delete copy.result_value;
                  return copy;
                });
                const val = e.target.value.replace(/[^0-9.]/g, "");
                const num = val === "" ? undefined : parseFloat(val);

                if (data.result_check_method === "percentage") {
                  onChange({ tawjihi_percentage: num });
                } else {
                  onChange({ tawjihi_total_score: num });
                }
              }}
              placeholder={
                data.result_check_method === "percentage"
                  ? "85.4"
                  : t("steps.qualificationData.totalScorePlaceholder")
              }
              className={`w-full h-11 rounded-xl border bg-card px-3 text-sm outline-none transition focus:ring-1 ${
                errors.result_value
                  ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                  : "border-input focus:border-primary focus:ring-primary"
              }`}
            />
            {errors.result_value && (
              <p className="text-xs text-red-500 font-medium mt-1">
                {errors.result_value}
              </p>
            )}
          </div>
        </div>

        {/* Action Buttons inside Card */}
        <div className="flex items-center justify-end gap-3 border-t border-border pt-6">
          <button
            type="button"
            onClick={handleResetClick}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border px-5 text-sm font-bold text-foreground hover:bg-muted transition active:scale-95"
          >
            <RotateCcw className="size-4" />
            {t("steps.qualificationData.reset")}
          </button>

          <button
            type="button"
            onClick={handleConfirmClick}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-extrabold text-primary-foreground shadow-md hover:bg-primary/95 transition active:scale-95"
          >
            <CheckCircle2 className="size-4" />
            {t("steps.qualificationData.confirm")}
          </button>
        </div>
      </div>
    </div>
  );
}
