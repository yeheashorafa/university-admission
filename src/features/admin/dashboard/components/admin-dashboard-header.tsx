"use client";

import { useTranslations } from "next-intl";

export function AdminDashboardHeader() {
  const t = useTranslations("admin");

  return (
    <header className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">
          {t("dashboardTitle")}
        </p>

        <h1 className="text-3xl font-bold text-primary md:text-4xl">
          {t("admissionOverview")}
        </h1>

        <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
          {t("admissionOverviewDescription")}
        </p>
      </div>
    </header>
  );
}