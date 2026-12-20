import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { FileCheck } from "lucide-react";
import { withLocale } from "@/constants/routes";

/** Shown instead of the secondary school stage: a submitted application locks that data. */
export function SubmittedApplicationNotice({ id, number }: { id: string | number; number: string }) {
  const t = useTranslations("application.submittedNotice");
  const locale = useLocale();

  return (
    <section data-testid="submitted-application-notice" className="space-y-4 rounded-3xl border border-border bg-card p-8 text-center shadow-sm">
      <FileCheck className="mx-auto size-10 text-primary" />
      <h2 className="text-xl font-bold text-foreground">{t("title")}</h2>
      <p className="text-sm text-muted-foreground">{t("message", { number })}</p>
      <Link href={withLocale(locale, `/status/${id}`)} className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:bg-primary/90">
        {t("link")}
      </Link>
    </section>
  );
}
