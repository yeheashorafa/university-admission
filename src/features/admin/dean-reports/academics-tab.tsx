"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ErrorState } from "@/components/common/error-state";
import { routes, withLocale } from "@/constants/routes";
import { useDeanFacultiesQuery } from "@/hooks/queries/use-dean-reports-queries";
import type { DeanFacultySummary } from "@/services/dean-reports.service";
import { RateSample, useLocalName, useRateText } from "./dean-figures";
import { AcademicsSkeleton } from "./skeletons";

export const facultyReportHref = (locale: string, facultyId: number) =>
  withLocale(locale, `${routes.adminDeanReportsAcademics}/${facultyId}`);

/** One card per faculty with its four figures. Every faculty is listed, one without applications as zeros. */
export function DeanReportsAcademicsTab() {
  const t = useTranslations("admin.deanReports");
  const { data, isPending, isError, error, refetch } = useDeanFacultiesQuery();

  if (isError) {
    return (
      <ErrorState
        title={t("academics.loadError")}
        description={error instanceof Error ? error.message : String(error)}
        onRetry={() => void refetch()}
      />
    );
  }
  if (isPending) return <AcademicsSkeleton />;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{t("figures.definitions")}</p>
      {data.length === 0 ? (
        <p className="rounded-xl border border-border bg-card p-5 text-center text-sm text-muted-foreground">
          {t("academics.facultiesEmpty")}
        </p>
      ) : (
        <ul data-faculties className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((faculty) => (
            <FacultyCard key={faculty.faculty_id} faculty={faculty} />
          ))}
        </ul>
      )}
    </div>
  );
}

function FacultyCard({ faculty }: { faculty: DeanFacultySummary }) {
  const t = useTranslations("admin.deanReports");
  const locale = useLocale();
  const localName = useLocalName();
  const rateText = useRateText();
  const name = localName(faculty.label, faculty.label_ar);

  const figures = [
    { key: "applications", label: t("figures.applications"), value: faculty.applications },
    { key: "accepted", label: t("figures.accepted"), value: faculty.accepted },
    { key: "rate", label: t("figures.acceptanceRate"), value: rateText(faculty.acceptance_rate.rate), note: <RateSample rate={faculty.acceptance_rate} /> },
    { key: "inProgress", label: t("figures.inProgress"), value: faculty.in_progress },
  ];

  return (
    <li data-faculty={faculty.faculty_id} className="flex min-w-0 flex-col rounded-xl border border-border bg-card card-shadow">
      <div className="flex items-baseline justify-between gap-3 border-b border-border px-5 py-4">
        <Link
          href={facultyReportHref(locale, faculty.faculty_id)}
          aria-label={t("academics.openFaculty", { name })}
          className="min-w-0 break-words text-base font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          {name}
        </Link>
        {!faculty.is_active && <span className="shrink-0 text-xs text-muted-foreground">{t("academics.inactive")}</span>}
      </div>
      <dl className="grid grid-cols-2 gap-px bg-border">
        {figures.map((figure) => (
          <div key={figure.key} data-figure={figure.key} className="min-w-0 bg-card px-5 py-3">
            <dt className="text-xs text-muted-foreground">{figure.label}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-foreground">{figure.value}</dd>
            {figure.note ? <dd className="text-xs text-muted-foreground">{figure.note}</dd> : null}
          </div>
        ))}
      </dl>
      {faculty.top_program ? (
        <p data-top-program className="mt-auto border-t border-border px-5 py-3 text-sm text-muted-foreground">
          {t("academics.topProgram")}{" "}
          <span className="font-semibold text-foreground">
            {t("academics.topProgramValue", {
              name: localName(faculty.top_program.label, faculty.top_program.label_ar),
              count: faculty.top_program.applications,
            })}
          </span>
        </p>
      ) : null}
    </li>
  );
}
