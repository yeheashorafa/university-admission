"use client";

import { useTranslations } from "next-intl";
import type { BasicPersonalData } from "../../types/application-form.types";
import type { SecondaryRecordOrigin } from "@/services/student-secondary-school-records.service";
import { formatEnglishName } from "../../utils/english-name";
import { PLACEHOLDER_CLASS, ReadOnlyField } from "../read-only-field";

type BasicDataStepProps = {
  data: BasicPersonalData;
  onChange: (updated: Partial<BasicPersonalData>) => void;
  /** The date of birth comes from the imported secondary school record: shown, not asked. */
  birthDateFromRecord?: boolean;
  /** The English name comes from the imported secondary school record: shown, not asked. */
  englishNameFromRecord?: boolean;
  /** Whether those record values are official, employee-confirmed or still unchecked. */
  recordOrigin?: SecondaryRecordOrigin;
};

export function BasicDataStep({ data, onChange, birthDateFromRecord, englishNameFromRecord, recordOrigin = "imported" }: BasicDataStepProps) {
  const t = useTranslations("application");

  const handleEnglishInputOnly = (
    field: keyof BasicPersonalData,
    val: string,
  ) => {
    // Keep only English alphabetic characters and spaces
    const sanitized = val.replace(/[^a-zA-Z\s]/g, "");
    onChange({ [field]: sanitized });
  };

  const sourceLabel =
    recordOrigin === "imported" ? t("steps.basicData.fromRecord") : t(`recordOrigin.source.${recordOrigin}`);
  const englishName = formatEnglishName({
    first: data.firstNameEn,
    father: data.fatherNameEn,
    grandfather: data.grandfatherNameEn,
    family: data.lastNameEn,
  });

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl font-bold text-foreground">
          {t("steps.basicData.heading", { number: 3 })}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          {t("steps.basicData.description")}
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.basicData.birthPlaceLabel")}
          </label>
          <select
            value={data.birthPlace}
            onChange={(e) => onChange({ birthPlace: e.target.value })}
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
          >
            <option value="">{t("steps.basicData.selectBirthPlace")}</option>
            <option value="inside_palestine">
              {t("steps.basicData.insidePalestine")}
            </option>
            <option value="outside_palestine">
              {t("steps.basicData.outsidePalestine")}
            </option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.basicData.birthCountryLabel")}
          </label>
          <select
            value={data.birthCountry}
            onChange={(e) => onChange({ birthCountry: e.target.value })}
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
          >
            <option value="Palestine">
              {t("steps.basicData.countries.palestine")}
            </option>
            <option value="Egypt">
              {t("steps.basicData.countries.egypt")}
            </option>
            <option value="Jordan">
              {t("steps.basicData.countries.jordan")}
            </option>
            <option value="Saudi Arabia">
              {t("steps.basicData.countries.saudiArabia")}
            </option>
            <option value="UAE">{t("steps.basicData.countries.uae")}</option>
            <option value="Other">
              {t("steps.basicData.countries.other")}
            </option>
          </select>
        </div>

        {birthDateFromRecord ? (
          <ReadOnlyField
            label={t("steps.basicData.birthDateLabel")}
            value={data.birthDate}
            sourceLabel={sourceLabel}
            mono
          />
        ) : (
          <div className="space-y-2">
            <label className="text-sm font-bold text-foreground block">
              {t("steps.basicData.birthDateLabel")}
            </label>
            <input
              type="date"
              value={data.birthDate}
              onChange={(e) => onChange({ birthDate: e.target.value })}
              className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            />
          </div>
        )}

        <div className="hidden sm:block" />

        {englishNameFromRecord ? (
          <>
            <ReadOnlyField label={t("steps.basicData.firstNameLabel")} value={data.firstNameEn} sourceLabel={sourceLabel} />
            <ReadOnlyField label={t("steps.basicData.fatherNameLabel")} value={data.fatherNameEn} sourceLabel={sourceLabel} />
            <ReadOnlyField label={t("steps.basicData.grandfatherNameLabel")} value={data.grandfatherNameEn} sourceLabel={sourceLabel} />
            <ReadOnlyField label={t("steps.basicData.familyNameLabel")} value={data.lastNameEn} sourceLabel={sourceLabel} />
          </>
        ) : (
          <>
        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.basicData.firstNameLabel")}
          </label>
          <input
            type="text"
            value={data.firstNameEn}
            onChange={(e) =>
              handleEnglishInputOnly("firstNameEn", e.target.value)
            }
            className={`w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none ${PLACEHOLDER_CLASS}`}
            placeholder={t("steps.basicData.placeholders.firstName")}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.basicData.fatherNameLabel")}
          </label>
          <input
            type="text"
            value={data.fatherNameEn}
            onChange={(e) =>
              handleEnglishInputOnly("fatherNameEn", e.target.value)
            }
            className={`w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none ${PLACEHOLDER_CLASS}`}
            placeholder={t("steps.basicData.placeholders.fatherName")}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.basicData.grandfatherNameLabel")}
          </label>
          <input
            type="text"
            value={data.grandfatherNameEn}
            onChange={(e) =>
              handleEnglishInputOnly("grandfatherNameEn", e.target.value)
            }
            className={`w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none ${PLACEHOLDER_CLASS}`}
            placeholder={t("steps.basicData.placeholders.grandfatherName")}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.basicData.familyNameLabel")}
          </label>
          <input
            type="text"
            value={data.lastNameEn}
            onChange={(e) =>
              handleEnglishInputOnly("lastNameEn", e.target.value)
            }
            className={`w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none ${PLACEHOLDER_CLASS}`}
            placeholder={t("steps.basicData.placeholders.familyName")}
          />
        </div>

          </>
        )}

        <div className="sm:col-span-2 rounded-xl border border-dashed border-border bg-muted/30 p-4 text-sm space-y-1">
          <p className="text-xs text-muted-foreground">{t("steps.basicData.englishNameFormatHint")}</p>
          {englishName && (
            <p>
              <span className="text-muted-foreground">{t("steps.basicData.englishNamePreview")} </span>
              <span className="font-bold text-foreground" dir="ltr">{englishName}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
