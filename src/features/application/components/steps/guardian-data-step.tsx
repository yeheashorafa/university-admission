"use client";

import { useTranslations } from "next-intl";
import { NATIONAL_ID_LENGTH } from "@/lib/personal-data";
import { PLACEHOLDER_CLASS } from "../read-only-field";
import type { GuardianData } from "../../types/application-form.types";

type GuardianDataStepProps = {
  data: GuardianData;
  onChange: (updated: Partial<GuardianData>) => void;
};

export function GuardianDataStep({ data, onChange }: GuardianDataStepProps) {
  const t = useTranslations("application");

  const relationships = [
    { id: "father", label: t("steps.guardianData.relationships.father") },
    { id: "mother", label: t("steps.guardianData.relationships.mother") },
    { id: "brother", label: t("steps.guardianData.relationships.brother") },
    { id: "sister", label: t("steps.guardianData.relationships.sister") },
    {
      id: "paternal_uncle",
      label: t("steps.guardianData.relationships.paternalUncle"),
    },
    {
      id: "maternal_uncle",
      label: t("steps.guardianData.relationships.maternalUncle"),
    },
    {
      id: "grandfather",
      label: t("steps.guardianData.relationships.grandfather"),
    },
    { id: "other", label: t("steps.guardianData.relationships.other") },
  ];

  const professions = [
    {
      id: "government_employee",
      label: t("steps.guardianData.professions.governmentEmployee"),
    },
    {
      id: "unrwa_employee",
      label: t("steps.guardianData.professions.unrwaEmployee"),
    },
    {
      id: "private_sector",
      label: t("steps.guardianData.professions.privateSector"),
    },
    { id: "merchant", label: t("steps.guardianData.professions.merchant") },
    { id: "craftsman", label: t("steps.guardianData.professions.craftsman") },
    { id: "teacher", label: t("steps.guardianData.professions.teacher") },
    { id: "military", label: t("steps.guardianData.professions.military") },
    { id: "unemployed", label: t("steps.guardianData.professions.unemployed") },
    { id: "retired", label: t("steps.guardianData.professions.retired") },
    { id: "other", label: t("steps.guardianData.professions.other") },
  ];

  const workplaces = [
    {
      id: "ministry_of_health",
      label: t("steps.guardianData.workplaces.health"),
    },
    {
      id: "ministry_of_education",
      label: t("steps.guardianData.workplaces.education"),
    },
    {
      id: "ministry_of_interior",
      label: t("steps.guardianData.workplaces.interior"),
    },
    {
      id: "ministry_of_finance",
      label: t("steps.guardianData.workplaces.finance"),
    },
    {
      id: "ministry_of_social_affairs",
      label: t("steps.guardianData.workplaces.socialAffairs"),
    },
    {
      id: "ministry_of_awqaf",
      label: t("steps.guardianData.workplaces.awqaf"),
    },
    {
      id: "ministry_of_justice",
      label: t("steps.guardianData.workplaces.justice"),
    },
    {
      id: "ministry_of_public_works",
      label: t("steps.guardianData.workplaces.publicWorks"),
    },
    {
      id: "ministry_of_agriculture",
      label: t("steps.guardianData.workplaces.agriculture"),
    },
    {
      id: "ministry_of_transportation",
      label: t("steps.guardianData.workplaces.transportation"),
    },
    { id: "unrwa", label: t("steps.guardianData.workplaces.unrwa") },
    {
      id: "private_sector",
      label: t("steps.guardianData.workplaces.privateSector"),
    },
    { id: "ngo", label: t("steps.guardianData.workplaces.ngo") },
    {
      id: "self_employed",
      label: t("steps.guardianData.workplaces.selfEmployed"),
    },
    { id: "other", label: t("steps.guardianData.workplaces.other") },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl font-bold text-foreground">
          {t("steps.guardianData.heading", { number: 4 })}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          {t("steps.guardianData.description")}
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.guardianData.relationshipLabel")}
          </label>
          <select
            value={data.guardianRelationship}
            onChange={(e) => onChange({ guardianRelationship: e.target.value })}
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
          >
            <option value="">
              {t("steps.guardianData.selectRelationship")}
            </option>
            {relationships.map((r) => (
              <option
                key={r.id}
                value={r.id}
              >
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.guardianData.fullNameLabel")}
          </label>
          <input
            type="text"
            value={data.guardianName}
            onChange={(e) => onChange({ guardianName: e.target.value })}
            className={`w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none ${PLACEHOLDER_CLASS}`}
            placeholder={t("steps.guardianData.fullNamePlaceholder")}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.guardianData.nationalIdLabel")}
          </label>
          <input
            type="text"
            value={data.guardianNationalId}
            onChange={(e) =>
              onChange({
                guardianNationalId: e.target.value
                  .replace(/\D/g, "")
                  .slice(0, NATIONAL_ID_LENGTH),
              })
            }
            className={`w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none ${PLACEHOLDER_CLASS}`}
            placeholder={t("steps.guardianData.nationalIdPlaceholder")}
            maxLength={NATIONAL_ID_LENGTH}
            inputMode="numeric"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.guardianData.occupationLabel")}
          </label>
          <select
            value={data.guardianJob}
            onChange={(e) => onChange({ guardianJob: e.target.value })}
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
          >
            <option value="">{t("steps.guardianData.selectOccupation")}</option>
            {professions.map((p) => (
              <option
                key={p.id}
                value={p.id}
              >
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.guardianData.workplaceLabel")}
          </label>
          <select
            value={data.guardianWorkplace}
            onChange={(e) => onChange({ guardianWorkplace: e.target.value })}
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
          >
            <option value="">{t("steps.guardianData.selectWorkplace")}</option>
            {workplaces.map((w) => (
              <option
                key={w.id}
                value={w.id}
              >
                {w.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.guardianData.mobileLabel")}
          </label>
          <input
            type="text"
            value={data.guardianPhone}
            onChange={(e) =>
              onChange({ guardianPhone: e.target.value.replace(/\D/g, "") })
            }
            className={`w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none ${PLACEHOLDER_CLASS}`}
            placeholder={t("steps.guardianData.mobilePlaceholder")}
          />
        </div>

        <div className="space-y-3">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.guardianData.fatherStatusLabel")}
          </label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                name="fatherStatus"
                checked={data.fatherStatus === "alive"}
                onChange={() => onChange({ fatherStatus: "alive" })}
                className="size-4 text-primary border-border focus:ring-primary"
              />
              {t("steps.guardianData.alive")}
            </label>
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                name="fatherStatus"
                checked={data.fatherStatus === "deceased"}
                onChange={() => onChange({ fatherStatus: "deceased" })}
                className="size-4 text-primary border-border focus:ring-primary"
              />
              {t("steps.guardianData.deceased")}
            </label>
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                name="fatherStatus"
                checked={data.fatherStatus === "abandoned"}
                onChange={() => onChange({ fatherStatus: "abandoned" })}
                className="size-4 text-primary border-border focus:ring-primary"
              />
              {t("steps.guardianData.abandoned")}
            </label>
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.guardianData.fatherWorksLabel")}
          </label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                name="fatherWorks"
                checked={data.fatherWorks === "yes"}
                onChange={() => onChange({ fatherWorks: "yes" })}
                className="size-4 text-primary border-border focus:ring-primary"
              />
              {t("steps.guardianData.yes")}
            </label>
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                name="fatherWorks"
                checked={data.fatherWorks === "no"}
                onChange={() => onChange({ fatherWorks: "no" })}
                className="size-4 text-primary border-border focus:ring-primary"
              />
              {t("steps.guardianData.no")}
            </label>
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.guardianData.motherWorksLabel")}
          </label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                name="motherWorks"
                checked={data.motherWorks === "yes"}
                onChange={() => onChange({ motherWorks: "yes" })}
                className="size-4 text-primary border-border focus:ring-primary"
              />
              {t("steps.guardianData.yes")}
            </label>
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                name="motherWorks"
                checked={data.motherWorks === "no"}
                onChange={() => onChange({ motherWorks: "no" })}
                className="size-4 text-primary border-border focus:ring-primary"
              />
              {t("steps.guardianData.no")}
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
