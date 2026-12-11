"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { AlertCircle, CheckCircle2, Loader2, X } from "lucide-react";
import { routes, withLocale } from "@/constants/routes";
import { useWizardSaveStore, type WizardSaveStatus } from "../stores/wizard-save-status.store";

export function ApplicationSaveStatus({
  status,
  retry,
}: {
  status: WizardSaveStatus;
  retry: (() => void) | null;
}) {
  const t = useTranslations("application");

  if (status === "idle") return null;

  return (
    <span
      role="status"
      className={
        status === "error"
          ? "flex items-center gap-2 text-sm font-medium text-destructive"
          : "hidden items-center gap-2 text-sm font-medium text-muted-foreground sm:flex"
      }
    >
      {status === "saving" && <Loader2 className="size-5 animate-spin text-primary" />}
      {status === "saved" && <CheckCircle2 className="size-5 text-primary" />}
      {status === "error" && <AlertCircle className="size-5" />}
      {t(`saveStatus.${status}`)}
      {status === "error" && retry && (
        <button type="button" onClick={retry} className="underline underline-offset-2">
          {t("saveStatus.retry")}
        </button>
      )}
    </span>
  );
}

export function ApplicationHeader() {
  const locale = useLocale();
  const t = useTranslations("application");
  const status = useWizardSaveStore((state) => state.status);
  const retry = useWizardSaveStore((state) => state.retry);

  return (
    <header className="border-b border-border bg-card">
      <div className="app-container flex h-20 items-center justify-between">
        <Link
          href={withLocale(locale, routes.dashboard)}
          className="text-xl font-bold text-primary"
        >
          {t("universityName")}
        </Link>

        <div className="flex items-center gap-4">
          <ApplicationSaveStatus status={status} retry={retry} />

          <Link
            href={withLocale(locale, routes.dashboard)}
            className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            aria-label={t("closeApplication")}
          >
            <X className="size-6" />
          </Link>
        </div>
      </div>
    </header>
  );
}