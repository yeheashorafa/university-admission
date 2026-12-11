"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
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
      <div
        role="alert"
        className="m-4 flex flex-col items-center gap-3 rounded-2xl border border-destructive/40 bg-card p-10 text-center shadow-[0px_4px_20px_rgba(0,77,64,0.05)]"
      >
        <AlertTriangle className="size-8 text-destructive" aria-hidden="true" />
        <h2 className="text-lg font-bold text-foreground">{t("errorTitle")}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{t("errorDescription")}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-5 text-sm font-extrabold text-primary-foreground shadow-md transition hover:bg-primary/90 active:scale-95"
          >
            {t("retry")}
          </button>
        )}
      </div>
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
