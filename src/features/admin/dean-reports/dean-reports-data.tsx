"use client";

import type { ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { useDeanReportsQuery, type DeanReportsData } from "@/hooks/queries/use-dean-reports-queries";
import type { ReportDateRange } from "@/services/admin-reports.service";
import { parseReportRange } from "./report-range";

/** Loads the date-filtered reports and handles their loading and error states. */
export function DeanReportsDataGate({
  children,
  above,
}: {
  children: (reports: DeanReportsData) => ReactNode;
  /** Content that renders its own loading state and stays visible meanwhile. */
  above?: (reports: DeanReportsData | undefined, range: ReportDateRange) => ReactNode;
}) {
  const t = useTranslations("admin.deanReports.page");
  const range = parseReportRange(useSearchParams());
  const { data: reports, isLoading, isError, error, refetch } = useDeanReportsQuery(range);

  return (
    <>
      {above?.(reports, range)}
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
