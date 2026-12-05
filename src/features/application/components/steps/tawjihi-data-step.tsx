"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { TawjihiData } from "../../types/application-form.types";

type TawjihiDataStepProps = {
  data: TawjihiData;
  onChange: (updated: Partial<TawjihiData>) => void;
};

export function TawjihiDataStep({ data, onChange }: TawjihiDataStepProps) {
  const t = useTranslations("application");
  const [error, setError] = useState<string | null>(null);

  const certTypes = [
    { id: "tawjihi", label: t("steps.tawjihiData.certificates.tawjihi") },
    { id: "other", label: t("steps.tawjihiData.certificates.other") },
  ];

  const branches = [
    { id: "scientific", label: t("steps.tawjihiData.branches.scientific") },
    { id: "literary", label: t("steps.tawjihiData.branches.literary") },
    { id: "industrial", label: t("steps.tawjihiData.branches.industrial") },
    { id: "commercial", label: t("steps.tawjihiData.branches.commercial") },
    { id: "sharia", label: t("steps.tawjihiData.branches.sharia") },
  ];

  const studyYears = ["2026", "2025", "2024", "2023", "2022", "2021"];

  const handlePercentageChange = (val: string) => {
    // Only numeric and dot allowed
    const sanitized = val.replace(/[^0-9.]/g, "");
    const parsed = parseFloat(sanitized);

    if (parsed > 100) {
      setError(t("steps.tawjihiData.percentageMaxError"));
    } else {
      setError(null);
    }
    onChange({ percentage: sanitized });
  };

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl font-bold text-foreground">
          {t("steps.tawjihiData.heading", { number: 2 })}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          {t("steps.tawjihiData.description")}
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.tawjihiData.certificateLabel")}
          </label>
          <select
            value={data.lastCertificate}
            onChange={(e) => onChange({ lastCertificate: e.target.value })}
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
          >
            {certTypes.map((c) => (
              <option
                key={c.id}
                value={c.id}
              >
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.tawjihiData.branchLabel")}
          </label>
          <select
            value={data.studyProgram}
            onChange={(e) => onChange({ studyProgram: e.target.value })}
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
          >
            <option value="">{t("steps.tawjihiData.selectBranch")}</option>
            {branches.map((b) => (
              <option
                key={b.id}
                value={b.id}
              >
                {b.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.tawjihiData.graduationYearLabel")}
          </label>
          <select
            value={data.studyYear}
            onChange={(e) => onChange({ studyYear: e.target.value })}
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
          >
            <option value="">{t("steps.tawjihiData.selectYear")}</option>
            {studyYears.map((y) => (
              <option
                key={y}
                value={y}
              >
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.tawjihiData.seatNumberLabel")}
          </label>
          <input
            type="text"
            value={data.seatNumber}
            onChange={(e) =>
              onChange({ seatNumber: e.target.value.replace(/\D/g, "") })
            }
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            placeholder={t("steps.tawjihiData.seatNumberPlaceholder")}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.tawjihiData.totalMarksLabel")}
          </label>
          <input
            type="text"
            value={data.totalMarks}
            onChange={(e) =>
              onChange({ totalMarks: e.target.value.replace(/[^0-9.]/g, "") })
            }
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            placeholder={t("steps.tawjihiData.totalMarksPlaceholder")}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.tawjihiData.percentageLabel")}
          </label>
          <input
            type="text"
            value={data.percentage}
            onChange={(e) => handlePercentageChange(e.target.value)}
            className={`w-full h-11 rounded-xl border bg-card px-3 text-sm outline-none transition focus:ring-1 ${
              error
                ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                : "border-input focus:border-primary focus:ring-primary"
            }`}
            placeholder="85.4"
          />
          {error && (
            <p className="text-xs text-red-500 font-medium mt-1">{error}</p>
          )}
        </div>

        <div className="space-y-2 sm:col-span-2">
          <label className="text-sm font-bold text-foreground block">
            {t("steps.tawjihiData.nationalIdLabel")}
          </label>
          <input
            type="text"
            value={data.nationalId}
            readOnly
            disabled
            className="w-full h-11 rounded-xl border border-input bg-muted px-3 text-sm text-muted-foreground outline-none cursor-not-allowed opacity-80 font-mono"
            placeholder={t("steps.tawjihiData.nationalIdPlaceholder")}
          />
        </div>
      </div>
    </div>
  );
}
