"use client";

import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import type { FinalConfirmationData } from "../../types/application-form.types";

type FinalConfirmationStepProps = {
  data: FinalConfirmationData;
  onChange: (updated: Partial<FinalConfirmationData>) => void;
  hasTawjihiRecord?: boolean;
};

export function FinalConfirmationStep({
  data,
  onChange,
  hasTawjihiRecord = true,
}: FinalConfirmationStepProps) {
  const t = useTranslations("application");

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl font-bold text-foreground">
          {t("steps.finalConfirmation.heading", { number: 10 })}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          {t("steps.finalConfirmation.description")}
        </p>
      </div>

      {!hasTawjihiRecord && (
        <div className="flex gap-4 p-5 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive">
          <AlertTriangle className="size-6 text-destructive shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-sm font-bold">
              {t("steps.finalConfirmation.noRecordTitle")}
            </h4>
            <p className="text-sm font-semibold leading-relaxed">
              {t("noTawjihiRecordMessage")}
            </p>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {/* Pledge Box */}
        <div className="flex gap-4 p-5 rounded-2xl border border-yellow-100 bg-yellow-50/30 dark:border-yellow-500/30 dark:bg-yellow-500/10">
          <AlertTriangle className="size-5 text-yellow-600 shrink-0 mt-0.5 dark:text-yellow-400" />
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-yellow-800 dark:text-yellow-300">
              {t("steps.finalConfirmation.pledgeTitle")}
            </h4>
            <p className="text-sm text-yellow-700 leading-relaxed dark:text-yellow-300">
              {t("steps.finalConfirmation.pledgeDescription")}
            </p>
          </div>
        </div>

        {/* Checkboxes */}
        <div className="space-y-4">
          <label className="flex items-start gap-3 p-4 rounded-xl border border-border bg-card hover:bg-muted/30 transition cursor-pointer select-none">
            <input
              type="checkbox"
              checked={data.confirmData}
              onChange={(e) => onChange({ confirmData: e.target.checked })}
              className="size-5 rounded text-primary border-border focus:ring-primary mt-0.5"
            />
            <div className="space-y-0.5">
              <span className="text-sm font-bold text-foreground block">
                {t("steps.finalConfirmation.confirmDataLabel")}
              </span>
              <span className="text-xs text-muted-foreground block">
                {t("steps.finalConfirmation.confirmDataHint")}
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 p-4 rounded-xl border border-border bg-card hover:bg-muted/30 transition cursor-pointer select-none">
            <input
              type="checkbox"
              checked={data.agreeTerms}
              onChange={(e) => onChange({ agreeTerms: e.target.checked })}
              className="size-5 rounded text-primary border-border focus:ring-primary mt-0.5"
            />
            <div className="space-y-0.5">
              <span className="text-sm font-bold text-foreground block">
                {t("steps.finalConfirmation.agreeTermsLabel")}
              </span>
              <span className="text-xs text-muted-foreground block">
                {t("steps.finalConfirmation.agreeTermsHint")}
              </span>
            </div>
          </label>
        </div>
      </div>
    </div>
  );
}
