"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ErrorState } from "@/components/common/error-state";
import { useDeanReportsQuery, type DeanReportsData } from "@/hooks/queries/use-dean-reports-queries";

/** Loads the reports for the backend's default period and handles their loading and error states. */
export function DeanReportsDataGate({
  children,
  skeleton,
  above,
}: {
  /** The loading shape of the page that asks for the reports. */
  skeleton: ReactNode;
  children: (reports: DeanReportsData) => ReactNode;
  /** Content that renders its own loading state and stays visible meanwhile. */
  above?: (reports: DeanReportsData | undefined) => ReactNode;
}) {
  const t = useTranslations("admin.deanReports.page");
  const { data: reports, isPending, isError, error, refetch } = useDeanReportsQuery();

  return (
    <>
      {above?.(reports)}
      {isPending ? (
        skeleton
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
