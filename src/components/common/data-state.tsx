"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ErrorState } from "@/components/common/error-state";
import { TableSkeleton } from "@/components/common/loading/table-skeleton";

type DataStateProps<T> = {
  /** True while the first load is pending (not while stale data is being refreshed). */
  isLoading: boolean;
  isError: boolean;
  data: T | null | undefined;
  onRetry?: () => void;
  emptyTitle: string;
  emptyDescription?: string;
  /** Overrides the default emptiness test (a nullish value or an empty array). */
  isEmpty?: (data: NonNullable<T>) => boolean;
  /** Skeleton shown while loading; defaults to a table skeleton. */
  loadingFallback?: ReactNode;
  children: ReactNode;
};

function defaultIsEmpty(data: unknown): boolean {
  return Array.isArray(data) && data.length === 0;
}

/**
 * Shows exactly one of: loading skeleton, error with retry, empty message, or the data.
 * The order matters: "empty" is only reached once loading has finished without an error,
 * so a slow or failed request is never reported as "no results".
 */
export function DataState<T>({
  isLoading,
  isError,
  data,
  onRetry,
  emptyTitle,
  emptyDescription,
  isEmpty,
  loadingFallback,
  children,
}: DataStateProps<T>) {
  const t = useTranslations("common.dataState");
  const hasData = data !== null && data !== undefined;
  const dataIsEmpty = !hasData || (isEmpty ? isEmpty(data as NonNullable<T>) : defaultIsEmpty(data));
  // Pages often derive their list with `?? []`, so an empty list while loading or failed
  // means "nothing yet", not "no results".
  const hasContent = !dataIsEmpty;

  if (isLoading && !hasContent) {
    return (
      <div role="status" aria-busy="true" aria-label={t("loading")}>
        {loadingFallback ?? <TableSkeleton columns={4} rows={5} />}
      </div>
    );
  }

  if (isError && !hasContent) {
    return (
      <ErrorState
        title={t("errorTitle")}
        description={t("errorDescription")}
        onRetry={onRetry}
        retryLabel={t("retry")}
      />
    );
  }

  if (dataIsEmpty) {
    return (
      <div className="p-10 text-center">
        <h2 className="text-xl font-bold text-primary">{emptyTitle}</h2>
        {emptyDescription && <p className="mt-2 text-muted-foreground">{emptyDescription}</p>}
      </div>
    );
  }

  return <>{children}</>;
}
