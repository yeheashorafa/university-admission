"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { useDeanReportsQuery, type DeanReportsData } from "@/hooks/queries/use-dean-reports-queries";

/** Loads the reports for the backend's default period and handles their loading and error states. */
export function DeanReportsDataGate({
  children,
  above,
}: {
  children: (reports: DeanReportsData) => ReactNode;
  /** Content that renders its own loading state and stays visible meanwhile. */
  above?: (reports: DeanReportsData | undefined) => ReactNode;
}) {
  const t = useTranslations("admin.deanReports.page");
  const { data: reports, isLoading, isError, error, refetch } = useDeanReportsQuery();

  return (
    <>
      {above?.(reports)}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-card rounded-[28px] border border-border shadow-sm">
          <Loader2 className="size-10 animate-spin text-primary mb-3" />
          <p className="text-sm font-bold text-muted-foreground">{t("p2")}</p>
        </div>
      ) : isError ? (
        <ErrorState
          title={t("h31")}
          description={error instanceof Error ? error.message : String(error)}
          onRetry={() => void refetch()}
        />
      ) : reports ? (
        children(reports)
      ) : null}
    </>
  );
}
