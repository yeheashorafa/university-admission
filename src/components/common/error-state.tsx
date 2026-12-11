"use client";

import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";

type ErrorStateProps = {
  title: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
};

type ErrorStateViewProps = Omit<ErrorStateProps, "retryLabel"> & { retryLabel: string };

/** Hook-free markup, kept separate so it can be exercised without a React renderer. */
export function ErrorStateView({ title, description, onRetry, retryLabel }: ErrorStateViewProps) {
  return (
    <div
      role="alert"
      className="m-4 flex flex-col items-center gap-3 rounded-2xl border border-destructive/40 bg-card p-10 text-center shadow-[0px_4px_20px_rgba(0,77,64,0.05)]"
    >
      <AlertTriangle className="size-8 text-destructive" aria-hidden="true" />
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
      {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-5 text-sm font-extrabold text-primary-foreground shadow-md transition hover:bg-primary/90 active:scale-95"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}

/** Themed error block. Text comes from the caller; the retry label falls back to the shared i18n key. */
export function ErrorState(props: ErrorStateProps) {
  const t = useTranslations("common.dataState");
  return <ErrorStateView {...props} retryLabel={props.retryLabel ?? t("retry")} />;
}
