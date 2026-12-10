"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AlertCircle, Inbox } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type DashboardCardShellProps = {
  title: string;
  description?: string;
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
  onRetry: () => void;
  skeletonClassName?: string;
  className?: string;
  children: ReactNode;
};

/** Frame shared by the dashboard charts and list: title plus loading, error and empty states. */
export function DashboardCardShell({
  title,
  description,
  isLoading,
  isError,
  isEmpty,
  onRetry,
  skeletonClassName = "h-56",
  className,
  children,
}: DashboardCardShellProps) {
  const t = useTranslations("admin.dashboard.overview");

  return (
    <section
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]",
        className,
      )}
    >
      <header className="mb-4">
        <h2 className="text-lg font-bold text-foreground">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </header>

      {isLoading ? (
        <div role="status" aria-label={t("loading")}>
          <Skeleton className={cn("w-full", skeletonClassName)} />
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="flex min-h-40 flex-col items-center justify-center gap-3 text-center"
        >
          <AlertCircle className="size-7 text-destructive" aria-hidden="true" />
          <p className="text-sm text-foreground">{t("error")}</p>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-muted"
          >
            {t("retry")}
          </button>
        </div>
      ) : isEmpty ? (
        <div className="flex min-h-40 flex-col items-center justify-center gap-2 text-center text-muted-foreground">
          <Inbox className="size-7" aria-hidden="true" />
          <p className="text-sm">{t("empty")}</p>
        </div>
      ) : (
        children
      )}
    </section>
  );
}
