"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CalendarDays,
  FileSearch,
  GraduationCap,
  Percent,
  Search,
  User,
} from "lucide-react";
import { routes, withLocale } from "@/constants/routes";
import { formatDateTime } from "@/lib/utils/application-formatters";
import type { WorkflowApplication } from "../../applications/data/applications-workflow.data";

/** A queue row; the program names let the card pick the current language. */
export type ManualReviewApplication = WorkflowApplication & {
  programNames?: { ar?: string; en?: string };
};

type ManualReviewWorkflowQueueProps = {
  applications: ManualReviewApplication[];
  search: string;
  onSearchChange: (value: string) => void;
  /** Filter "unconfirmed secondary school data": shown for the admission employee only. */
  unconfirmedOnly?: boolean;
  onUnconfirmedOnlyChange?: (value: boolean) => void;
};

function normalizeSearchText(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[ًٌٍَُِّْ]/g, "");
}

export function ManualReviewWorkflowQueue({
  applications,
  search,
  onSearchChange,
  unconfirmedOnly = false,
  onUnconfirmedOnlyChange,
}: ManualReviewWorkflowQueueProps) {
  const locale = useLocale();
  const t = useTranslations("admin.manualReview");
  const workflowT = useTranslations("admin.applicationWorkflow");

  const filteredApplications = useMemo(() => {
    const searchValue = normalizeSearchText(search);

    if (!searchValue) return applications;

    return applications.filter((application) => {
      const searchableText = normalizeSearchText(
        [
          application.applicationNo,
          application.studentName,
          application.nationalId,
          application.selectedProgram,
          application.faculty,
          application.average,
          application.currentStatus,
          workflowT(`statuses.${application.currentStatus}`),
        ].join(" ")
      );

      return searchableText.includes(searchValue);
    });
  }, [applications, search, workflowT]);

  return (
    <section className="rounded-[28px] border border-border bg-card p-5 shadow-[0px_12px_35px_rgba(118,188,33,0.07)]">
      <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-xl font-bold text-primary">
            {t("queueTitle")}
          </h2>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {t("queueDescription")}
          </p>
        </div>

        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />

          <input
            type="text"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-12 w-full rounded-[16px] border border-input bg-background px-4 ps-10 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </div>
      </div>

      {onUnconfirmedOnlyChange && (
        <label className="mb-5 inline-flex cursor-pointer items-center gap-2 rounded-[14px] border border-border bg-background px-4 py-2.5 text-sm font-bold text-foreground">
          <input
            type="checkbox"
            data-testid="unconfirmed-filter"
            checked={unconfirmedOnly}
            onChange={(event) => onUnconfirmedOnlyChange(event.target.checked)}
            className="size-4 accent-primary"
          />
          {t("unconfirmedFilter")}
        </label>
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        {filteredApplications.map((application) => (
          <ManualReviewApplicationCard
            key={application.id}
            application={application}
            locale={locale}
          />
        ))}
      </div>

      {filteredApplications.length === 0 && (
        <div className="rounded-[20px] border border-dashed border-border bg-muted/40 p-8 text-center">
          <p className="font-bold text-foreground">{t("emptyTitle")}</p>

          <p className="mt-2 text-sm text-muted-foreground">
            {t("emptyDescription")}
          </p>
        </div>
      )}
    </section>
  );
}

type ManualReviewApplicationCardProps = {
  application: ManualReviewApplication;
  locale: string;
};

/** The program's name in the current language; English is the fallback for any other language. */
function programLabel(application: ManualReviewApplication, locale: string) {
  const names = application.programNames;
  const localized = locale === "ar" ? names?.ar || names?.en : names?.en || names?.ar;
  return localized || application.selectedProgram;
}

/** 0-100 from a value such as "91.25%", or null when the average is not a number. */
function averagePercent(average: string) {
  const value = Number.parseFloat(average);
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : null;
}

function ManualReviewApplicationCard({
  application,
  locale,
}: ManualReviewApplicationCardProps) {
  const t = useTranslations("admin.manualReview");
  const workflowT = useTranslations("admin.applicationWorkflow");
  const percent = averagePercent(application.average);

  return (
    <article className="flex h-full flex-col rounded-[24px] border border-border bg-background p-5 transition hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0px_14px_40px_rgba(118,188,33,0.10)] focus-within:border-primary/40">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs font-bold text-secondary">
          {application.applicationNo}
        </p>
        {application.secondaryRecordStatus === "unconfirmed" && (
          <span
            data-testid="unconfirmed-badge"
            className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/20 dark:text-amber-300"
          >
            {t("unconfirmedBadge")}
          </span>
        )}
      </div>

      <h3 className="mt-2 break-words text-2xl font-bold leading-snug text-primary">
        {application.studentName}
      </h3>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <div className="rounded-[16px] border border-border bg-card p-3">
          <div className="mb-2 flex items-center gap-2 text-primary">
            <span className="flex size-9 items-center justify-center rounded-[12px] bg-primary/10">
              <Percent className="size-4" />
            </span>
            <p className="text-xs text-muted-foreground">{t("average")}</p>
          </div>

          <p className="text-lg font-bold text-foreground">{application.average}</p>

          {percent !== null && (
            <div
              role="progressbar"
              aria-label={t("average")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted"
            >
              <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
            </div>
          )}
        </div>

        <InfoItem
          icon={GraduationCap}
          label={t("major")}
          value={
            application.hasProgram === false
              ? workflowT("noProgramYet")
              : programLabel(application, locale)
          }
        />
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <InfoItem
          icon={CalendarDays}
          label={t("createdAt")}
          value={formatDateTime(application.createdAt, locale)}
        />

        <div className="rounded-[16px] border border-border bg-card p-3">
          <p className="text-xs text-muted-foreground">{t("currentStatus")}</p>

          <p className="mt-1 text-sm font-bold text-primary">
            {workflowT(`statuses.${application.currentStatus}`)}
          </p>
        </div>
      </div>

      <Link
        href={withLocale(locale, `${routes.adminApplications}/${application.id}`)}
        className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-[16px] bg-primary text-sm font-bold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
      >
        <FileSearch className="size-4" />
        {t("reviewApplication")}
      </Link>
    </article>
  );
}

type InfoItemProps = {
  icon: typeof User;
  label: string;
  value: string;
};

function InfoItem({ icon: Icon, label, value }: InfoItemProps) {
  return (
    <div className="rounded-[16px] border border-border bg-card p-3">
      <div className="mb-2 flex items-center gap-2 text-primary">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-primary/10">
          <Icon className="size-4" />
        </span>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>

      <p className="break-words text-sm font-bold leading-6 text-foreground">{value}</p>
    </div>
  );
}
