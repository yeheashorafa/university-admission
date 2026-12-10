"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { FileSearch } from "lucide-react";
import { routes, withLocale } from "@/constants/routes";

export function StatusEmptyState() {
  const locale = useLocale();
  const t = useTranslations("studentStatusWorkflow");

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 rounded-2xl border border-dashed border-border bg-muted/20 p-10 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <FileSearch className="size-7" aria-hidden="true" />
      </div>
      <h2 className="text-xl font-bold text-primary">{t("noApplications")}</h2>
      <p className="max-w-md text-sm leading-7 text-muted-foreground">{t("noApplicationsDescription")}</p>
      <Link
        href={withLocale(locale, routes.newApplication)}
        className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
      >
        {t("startApplication")}
      </Link>
    </section>
  );
}
