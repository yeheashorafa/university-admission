"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ErrorState } from "@/components/common/error-state";
import { StatStrip } from "@/components/common/stat-strip";
import { routes, withLocale } from "@/constants/routes";
import { useDeanFacultiesQuery, useDeanRegistrationQuery } from "@/hooks/queries/use-dean-reports-queries";
import type { DeanFunnelStep } from "@/services/dean-reports.service";
import { facultyReportHref } from "./academics-tab";
import { RateSample, useLocalName, useRateText } from "./dean-figures";
import { Bone, SkeletonStatus } from "./skeletons";

/** The funnel steps the overview leads with: where students start, send and end. */
export const OVERVIEW_STEPS = ["students_registered", "students_submitted", "students_accepted"] as const;

/**
 * The reports' overview: the registration funnel and the faculties, all time. The stages, the overdue count and
 * the accepted and rejected totals are on the dean's home page, so they are not repeated here.
 */
export function DeanReportsOverviewTab() {
  const t = useTranslations("admin.deanReports");

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">{t("figures.definitions")}</p>
      <FunnelFigures />
      <FacultyList />
    </div>
  );
}

function FunnelFigures() {
  const t = useTranslations("admin.deanReports");
  const rateText = useRateText();
  const { data, isPending, isError, refetch } = useDeanRegistrationQuery();

  if (isError) return <ErrorState title={t("registration.loadError")} onRetry={() => void refetch()} />;
  if (isPending) {
    return (
      <SkeletonStatus>
        <div data-skeleton-card className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border bg-border">
          {OVERVIEW_STEPS.map((step) => (
            <div key={step} className="bg-card px-4 py-3">
              <Bone className="h-4 w-16" />
              <Bone className="mt-2 h-8 w-12" />
            </div>
          ))}
        </div>
      </SkeletonStatus>
    );
  }

  const steps = data.funnel_steps ?? [];
  const note = (step: DeanFunnelStep | undefined) => {
    if (!step || step.denominator === null) return undefined;
    return step.rate === null
      ? t("figures.noRate")
      : t("overview.stepShare", { rate: rateText(step.rate), denominator: step.denominator });
  };

  return (
    <StatStrip
      stats={OVERVIEW_STEPS.map((key) => {
        const step = steps.find((row) => row.step === key);
        return { key, label: t(`registration.funnel.${key}`), value: data.funnel[key], note: note(step) };
      })}
    />
  );
}

function FacultyList() {
  const t = useTranslations("admin.deanReports");
  const locale = useLocale();
  const localName = useLocalName();
  const rateText = useRateText();
  const { data, isPending, isError, refetch } = useDeanFacultiesQuery();

  if (isError) return <ErrorState title={t("academics.loadError")} onRetry={() => void refetch()} />;

  return (
    <section data-overview-faculties data-skeleton-card={isPending || undefined} className="min-w-0 overflow-hidden rounded-xl border border-border bg-card card-shadow">
      <div className="flex items-baseline justify-between gap-3 border-b border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground">{t("overview.faculties")}</h2>
        <Link
          href={withLocale(locale, routes.adminDeanReportsAcademics)}
          className="shrink-0 text-sm font-semibold text-accent-foreground underline underline-offset-4"
        >
          {t("overview.allFaculties")}
        </Link>
      </div>
      {isPending ? (
        <SkeletonStatus className="divide-y divide-border">
          {[0, 1, 2].map((row) => (
            <div key={row} className="px-5 py-3">
              <Bone className="h-6 w-full" />
            </div>
          ))}
        </SkeletonStatus>
      ) : data.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t("academics.facultiesEmpty")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {data.map((faculty) => (
            <li key={faculty.faculty_id} data-faculty={faculty.faculty_id}>
              <Link
                href={facultyReportHref(locale, faculty.faculty_id)}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3 hover:bg-muted"
              >
                <span className="min-w-0 break-words text-sm font-semibold text-foreground">
                  {localName(faculty.label, faculty.label_ar)}
                </span>
                <span className="flex items-baseline gap-4 text-sm text-muted-foreground">
                  <span>{t("overview.applicationsCount", { count: faculty.applications })}</span>
                  <span>
                    {t("overview.acceptanceShort", { rate: rateText(faculty.acceptance_rate.rate) })}
                  </span>
                </span>
                {faculty.applications > 0 && (
                  <span className="w-full text-xs text-muted-foreground">
                    <RateSample figures={faculty} />
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
