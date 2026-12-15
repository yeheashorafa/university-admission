"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { FileUp, UserCircle2 } from "lucide-react";
import { routes, withLocale } from "@/constants/routes";
import { useStudentApplicationsQuery } from "@/hooks/queries/use-application-queries";
import { useStudentDashboardQuery } from "@/hooks/queries/use-application-queries";

type Translate = (key: string, values?: Record<string, string>) => string;

/** Text for one `missing_items` entry: `personal_info.<field>`, `secondary_school_record` or `document:<type>`. */
function missingItemLabel(item: string, t: Translate): string {
  if (item.startsWith("document:")) {
    return t("missingItems.document", { name: item.slice("document:".length).replaceAll("_", " ") });
  }
  const key = item.replace(".", "_");
  return MISSING_ITEM_KEYS.has(key) ? t(`missingItems.${key}`) : t("missingItems.other", { name: item });
}

export const MISSING_ITEM_KEYS = new Set([
  "personal_info_first_name_ar",
  "personal_info_father_name_ar",
  "personal_info_grandfather_name_ar",
  "personal_info_family_name_ar",
  "personal_info_gender",
  "personal_info_nationality",
  "personal_info_identity",
  "secondary_school_record",
]);

export function ProfileCompletionCard() {
  const locale = useLocale();
  const t = useTranslations("dashboard");

  const { data: applications } = useStudentApplicationsQuery();
  const { data: dashboard } = useStudentDashboardQuery();

  const activeApp = applications?.[0];
  const isAccepted = activeApp?.status === "accepted";

  // The percentage comes from the API; without it there is nothing honest to show.
  if (!isAccepted || dashboard?.profileCompletion == null) {
    return null;
  }

  const completionPercent = Math.min(100, Math.max(0, Math.round(dashboard.profileCompletion)));
  const missingItems = dashboard.missingItems;

  return (
    <section className="rounded-xl border border-border bg-card p-6 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h2 className="flex items-center gap-2 text-xl font-bold text-primary">
          <UserCircle2 className="size-6 text-secondary" />
          {t("profileCompletion")}
        </h2>

        <span className="w-max rounded-full bg-secondary/15 px-3 py-1 text-sm font-bold text-secondary">
          {completionPercent}%
        </span>
      </div>

      <div className="mb-4 h-3 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${completionPercent}%` }}
        />
      </div>

      {completionPercent < 100 ? (
        <>
          <p className="mb-4 leading-7 text-muted-foreground">
            {t("profileCompletionDescription")}
          </p>

          {missingItems.length > 0 && (
            <ul className="mb-6 list-disc space-y-1 ps-6 text-sm text-foreground">
              {missingItems.map((item) => (
                <li key={item}>{missingItemLabel(item, t)}</li>
              ))}
            </ul>
          )}

          <Link
            href={withLocale(locale, routes.documents)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 text-sm font-bold text-accent-foreground transition hover:bg-accent/90"
          >
            <FileUp className="size-5" />
            {t("completeProfile")}
          </Link>
        </>
      ) : (
        <p className="leading-7 font-medium text-primary">
          {t("profileCompleteMessage")}
        </p>
      )}
    </section>
  );
}