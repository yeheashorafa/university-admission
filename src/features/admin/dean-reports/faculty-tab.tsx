"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { ErrorState } from "@/components/common/error-state";
import { StatStrip } from "@/components/common/stat-strip";
import { routes, withLocale } from "@/constants/routes";
import { useDeanFacultyQuery } from "@/hooks/queries/use-dean-reports-queries";
import { extractApiError } from "@/lib/api/api-error";
import type { DeanFacultyProgram, DeanFacultyReport } from "@/services/dean-reports.service";
import { DASH, RateSample, useLocalName, useRateText } from "./dean-figures";
import { Bone, SkeletonStatus } from "./skeletons";

export const FACULTY_SORTS = ["applications", "accepted", "rate", "name"] as const;
export type FacultySort = (typeof FACULTY_SORTS)[number];

const FIELD =
  "h-12 w-full rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground outline-none hover:border-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/15";

/**
 * Programs matching the search, in the chosen order. Ties keep the backend's order. A program without a rate
 * goes last when sorting by rate. The rate is the one of decided applications: progress_rate would push down a
 * program only because work is waiting.
 */
export function filterAndSortPrograms(
  programs: DeanFacultyProgram[],
  search: string,
  sort: FacultySort,
  name: (program: DeanFacultyProgram) => string,
  locale: string,
) {
  const query = search.trim().toLocaleLowerCase(locale);
  const matching = programs.filter((program) =>
    !query || [program.label, program.label_ar].some((label) => label?.toLocaleLowerCase(locale).includes(query)),
  );
  const compare: Record<FacultySort, (a: DeanFacultyProgram, b: DeanFacultyProgram) => number> = {
    applications: (a, b) => b.applications - a.applications,
    accepted: (a, b) => b.accepted - a.accepted,
    rate: (a, b) => (b.acceptance_rate.rate ?? -1) - (a.acceptance_rate.rate ?? -1),
    name: (a, b) => name(a).localeCompare(name(b), locale),
  };
  return [...matching].sort(compare[sort]);
}

export function DeanReportsFacultyTab({ facultyId }: { facultyId: string }) {
  const t = useTranslations("admin.deanReports");
  const locale = useLocale();
  const { data, isPending, isError, error, refetch } = useDeanFacultyQuery(facultyId);
  const isNumeric = /^[0-9]+$/.test(facultyId);
  const isNotFound = !isNumeric || (isError && extractApiError(error).status === 404);

  const back = (
    <Link
      href={withLocale(locale, routes.adminDeanReportsAcademics)}
      className="self-start text-sm font-semibold text-accent-foreground underline underline-offset-4"
    >
      {t("faculty.back")}
    </Link>
  );

  if (isNotFound) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <p role="alert" className="rounded-xl border border-border bg-card p-5 text-sm font-semibold text-foreground">
          {t("faculty.notFound")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {back}
      {isError ? (
        <ErrorState
          title={t("faculty.loadError")}
          description={error instanceof Error ? error.message : String(error)}
          onRetry={() => void refetch()}
        />
      ) : isPending ? (
        <FacultySkeleton />
      ) : (
        <FacultyReport report={data} />
      )}
    </div>
  );
}

function FacultyReport({ report }: { report: DeanFacultyReport }) {
  const t = useTranslations("admin.deanReports");
  const tStatus = useTranslations("admin.applicationWorkflow.statuses");
  const locale = useLocale();
  const localName = useLocalName();
  const rateText = useRateText();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<FacultySort>("applications");
  const { totals } = report;

  const programName = (program: DeanFacultyProgram) => localName(program.label, program.label_ar);
  const programs = filterAndSortPrograms(report.programs, search, sort, programName, locale);
  const statusText = (status: string) => (tStatus.has(status) ? tStatus(status) : status);

  return (
    <>
      <div>
        <h2 data-faculty-title className="break-words text-xl font-bold text-foreground md:text-2xl">
          {localName(report.faculty.label, report.faculty.label_ar)}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("figures.definitions")}</p>
      </div>

      <StatStrip
        stats={[
          { key: "applications", label: t("figures.applications"), value: totals.applications },
          { key: "accepted", label: t("figures.accepted"), value: totals.accepted },
          {
            key: "rate",
            label: t("figures.acceptanceRate"),
            value: rateText(totals.acceptance_rate.rate),
            note: <RateSample figures={totals} />,
          },
        ]}
      />

      <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-card card-shadow">
        <div className="grid grid-cols-1 gap-4 border-b border-border p-4 sm:grid-cols-3 sm:items-end sm:p-5">
          <div className="sm:col-span-2">
            <label htmlFor="dean-program-search" className="mb-2 block text-sm font-medium text-muted-foreground">
              {t("faculty.searchLabel")}
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
              <input
                id="dean-program-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("faculty.searchPlaceholder")}
                className={`${FIELD} ps-10`}
              />
            </div>
          </div>
          <div>
            <label htmlFor="dean-program-sort" className="mb-2 block text-sm font-medium text-muted-foreground">
              {t("faculty.sortLabel")}
            </label>
            <select
              id="dean-program-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as FacultySort)}
              className={FIELD}
            >
              {FACULTY_SORTS.map((option) => (
                <option key={option} value={option}>
                  {t(`faculty.sort.${option}`)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {report.programs.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t("faculty.empty")}</p>
        ) : programs.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t("faculty.noMatch")}</p>
        ) : (
          <>
          {/* On a phone five columns do not fit: each programme is a card, led by its name and rate. */}
          <ul data-program-cards className="divide-y divide-border sm:hidden">
            {programs.map((program) => (
              <li key={program.program_id} data-program={program.program_id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 break-words font-semibold text-foreground">
                    {programName(program)}
                    {!program.is_active && (
                      <span className="ms-2 text-xs font-normal text-muted-foreground">{t("academics.inactive")}</span>
                    )}
                  </p>
                  <div className="shrink-0 text-end">
                    <span data-program-rate className="text-lg font-bold tabular-nums text-foreground">{rateText(program.acceptance_rate.rate)}</span>
                    <span className="block text-xs text-muted-foreground">
                      <RateSample figures={program} />
                    </span>
                  </div>
                </div>
                <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <div className="flex gap-1">
                    <dt>{t("figures.applications")}</dt>
                    <dd className="font-semibold tabular-nums text-foreground"><bdi>{program.applications}</bdi></dd>
                  </div>
                  <div className="flex gap-1">
                    <dt>{t("figures.accepted")}</dt>
                    <dd className="font-semibold tabular-nums text-foreground"><bdi>{program.accepted}</bdi></dd>
                  </div>
                  <div className="flex gap-1">
                    <dt>{t("faculty.dominantStatus")}</dt>
                    <dd className="text-foreground">
                      {program.dominant_status === null
                        ? DASH
                        : t("faculty.dominant", { status: statusText(program.dominant_status), count: program.dominant_status_count })}
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
          <div className="hidden sm:block overflow-x-auto">
            <table data-programs className="w-full min-w-[36rem] border-collapse text-start text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 text-start font-semibold sm:px-5">{t("faculty.program")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold sm:px-5">{t("figures.applications")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold sm:px-5">{t("figures.accepted")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold sm:px-5">{t("figures.acceptanceRate")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold sm:px-5">{t("faculty.dominantStatus")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {programs.map((program) => (
                  <tr key={program.program_id} data-program={program.program_id}>
                    <td className="px-4 py-3 font-semibold text-foreground sm:px-5">
                      {programName(program)}
                      {!program.is_active && (
                        <span className="ms-2 text-xs font-normal text-muted-foreground">{t("academics.inactive")}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-foreground sm:px-5">{program.applications}</td>
                    <td className="px-4 py-3 tabular-nums text-foreground sm:px-5">{program.accepted}</td>
                    <td className="px-4 py-3 sm:px-5">
                      <span className="font-semibold tabular-nums text-foreground">{rateText(program.acceptance_rate.rate)}</span>
                      <span className="block text-xs text-muted-foreground">
                        <RateSample figures={program} />
                      </span>
                    </td>
                    <td className="px-4 py-3 text-foreground sm:px-5">
                      {program.dominant_status === null
                        ? DASH
                        : t("faculty.dominant", { status: statusText(program.dominant_status), count: program.dominant_status_count })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>
    </>
  );
}

/** The title, the three figures and a few table rows. */
export function FacultySkeleton() {
  return (
    <SkeletonStatus className="flex flex-col gap-6">
      <div>
        <Bone className="h-8 w-56 max-w-full" />
        <Bone className="mt-2 h-4 w-96 max-w-full" />
      </div>
      <div data-skeleton-card className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border bg-border">
        {[0, 1, 2].map((figure) => (
          <div key={figure} className="bg-card px-4 py-3">
            <Bone className="h-4 w-16" />
            <Bone className="mt-2 h-8 w-12" />
          </div>
        ))}
      </div>
      <div data-skeleton-card className="rounded-xl border border-border bg-card p-5">
        <Bone className="h-12 w-full" />
        {[0, 1, 2, 3].map((row) => (
          <Bone key={row} className="mt-4 h-8 w-full" />
        ))}
      </div>
    </SkeletonStatus>
  );
}
