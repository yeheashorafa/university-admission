"use client";

import { useTranslations } from "next-intl";
import type { AdmissionTypeData } from "../../types/application-form.types";

type AdmissionTypeStepProps = {
  data: AdmissionTypeData;
  onChange: (updated: Partial<AdmissionTypeData>) => void;
};

export function AdmissionTypeStep({ data, onChange }: AdmissionTypeStepProps) {
  const t = useTranslations("application");

  const admissionTypes = [
    {
      id: "bachelor",
      title: t("steps.admissionType.degrees.bachelor.title"),
      description: t("steps.admissionType.degrees.bachelor.description"),
    },
    {
      id: "diploma",
      title: t("steps.admissionType.degrees.diploma.title"),
      description: t("steps.admissionType.degrees.diploma.description"),
    },
    {
      id: "bridging",
      title: t("steps.admissionType.degrees.bridging.title"),
      description: t("steps.admissionType.degrees.bridging.description"),
    },
  ];

  const studentTypes = [
    {
      id: "local",
      title: t("steps.admissionType.studentTypes.local"),
    },
    {
      id: "international",
      title: t("steps.admissionType.studentTypes.international"),
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl font-bold text-foreground">
          {t("steps.admissionType.heading", { number: 1 })}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          {t("steps.admissionType.description")}
        </p>
      </div>

      <div className="space-y-6">
        <div className="space-y-3">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.admissionType.studyDegreeLabel")}
          </label>
          <div className="grid gap-4 md:grid-cols-3">
            {admissionTypes.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => onChange({ admissionType: type.id })}
                className={`flex flex-col text-start p-5 rounded-2xl border-2 transition ${
                  data.admissionType === type.id
                    ? "border-primary bg-primary/5 shadow-md"
                    : "border-border hover:border-primary/20 hover:bg-muted/50"
                }`}
              >
                <span className="font-bold text-foreground">{type.title}</span>
                <span className="text-xs text-muted-foreground mt-2 leading-relaxed">
                  {type.description}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.admissionType.studentTypeLabel")}
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            {studentTypes.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => onChange({ studentType: type.id })}
                className={`flex items-center gap-3 p-4 rounded-xl border-2 transition text-start ${
                  data.studentType === type.id
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border hover:border-primary/20 hover:bg-muted/50"
                }`}
              >
                <div
                  className={`size-4 rounded-full border flex items-center justify-center ${
                    data.studentType === type.id
                      ? "border-primary"
                      : "border-muted-foreground"
                  }`}
                >
                  {data.studentType === type.id && (
                    <div className="size-2 rounded-full bg-primary" />
                  )}
                </div>
                <span className="text-sm font-bold text-foreground">
                  {type.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
