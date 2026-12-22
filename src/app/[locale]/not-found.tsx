"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { routes, withLocale } from "@/constants/routes";

/** Shown for any unknown path under a language, in that language (the layout gives it the language and direction). */
export default function LocaleNotFound() {
  const locale = useLocale();
  const t = useTranslations("notFoundPage");

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <section className="w-full max-w-xl rounded-2xl border border-border bg-card p-8 text-center shadow-[0px_8px_30px_rgba(0,77,64,0.08)]">
        <p className="mb-3 text-sm font-bold uppercase tracking-[0.3em] text-secondary">
          {t("badge")}
        </p>

        <h1 className="text-3xl font-bold text-primary">{t("title")}</h1>

        <p className="mt-4 leading-7 text-muted-foreground">
          {t("description")}
        </p>

        <div className="mt-6 flex justify-center">
          <Link
            href={withLocale(locale, routes.home)}
            className="inline-flex h-12 items-center justify-center rounded-lg bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
          >
            {t("home")}
          </Link>
        </div>
      </section>
    </main>
  );
}
