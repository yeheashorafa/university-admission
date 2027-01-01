"use client";

import { useTranslations } from "next-intl";

/** Names the path of the application. V1 offers one, so there is nothing to choose here. */
export function AdmissionTypeStep({ pathName }: { pathName?: string }) {
  const t = useTranslations("application");

  return (
    <div className="space-y-8">
      <h3 className="text-xl font-bold text-foreground">{t("steps.admissionType.heading", { number: 2 })}</h3>
      {pathName && (
        <p className="rounded-2xl border-2 border-primary bg-primary/5 p-5 font-bold text-foreground shadow-md">{pathName}</p>
      )}
    </div>
  );
}
