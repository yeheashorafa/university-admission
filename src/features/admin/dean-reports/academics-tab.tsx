"use client";

import { Fragment, useState, type ReactNode } from "react";
import Link from "next/link";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { ErrorState } from "@/components/common/error-state";
import { routes, withLocale } from "@/constants/routes";
import { useDeanFacultiesQuery, useDeanStalledQuery } from "@/hooks/queries/use-dean-reports-queries";
import { cn } from "@/lib/utils";
import type { DeanFacultySummary } from "@/services/dean-reports.service";
import { AnswerSentence } from "./answer-sentence";
import {
  DEFAULT_FACULTY_SORT,
  facultiesAnswer,
  sortFaculties,
  type FacultySort,
  type FacultySortColumn,
} from "./answer-sentences";
import { CancelledAcceptances, DASH, isolate, RateCount, richValue, useCountLabel, useCountText, useLocalName, useRateText } from "./dean-figures";
import { AcademicsSkeleton } from "./skeletons";

export const facultyReportHref = (locale: string, facultyId: number) =>
  withLocale(locale, `${routes.adminDeanReportsAcademics}/${facultyId}`);

/**
 * The faculties page (§2.2): one answer, then the faculties with applications in a sortable table (a card each on a
 * phone), then one line naming the faculties without applications.
 */
export function DeanReportsAcademicsTab() {
  const t = useTranslations("admin.deanReports");
  const locale = useLocale();
  const localName = useLocalName();
  const faculties = useDeanFacultiesQuery();
  const stalled = useDeanStalledQuery();
  const [sort, setSort] = useState<FacultySort>(DEFAULT_FACULTY_SORT);

  if (faculties.isError) {
    return (
      <ErrorState
        title={t("academics.loadError")}
        description={faculties.error instanceof Error ? faculties.error.message : String(faculties.error)}
        onRetry={() => void faculties.refetch()}
      />
    );
  }
  if (faculties.isPending) return <AcademicsSkeleton />;

  const rows = faculties.data;
  if (rows.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-card p-5 text-center text-sm text-muted-foreground">
        {t("academics.facultiesEmpty")}
      </p>
    );
  }

  const nameOf = (row: DeanFacultySummary) => localName(row.label, row.label_ar);
  const thresholdDays = stalled.data?.threshold_days;
  const withApplications = sortFaculties(rows.filter((row) => row.applications > 0), sort, nameOf, locale);
  const withoutApplications = rows.filter((row) => row.applications === 0);
  const showStalled = rows.some((row) => row.stalled !== undefined);

  return (
    <div className="flex flex-col gap-4">
      <AnswerSentence
        parts={thresholdDays === undefined ? null : facultiesAnswer(rows, thresholdDays, nameOf)}
        isPending={stalled.isPending}
      />
      <p className="text-sm text-muted-foreground">{t("figures.definitions")}</p>
      {withApplications.length > 0 ? (
        <>
          <FacultiesTable rows={withApplications} sort={sort} onSort={setSort} showStalled={showStalled} thresholdDays={thresholdDays} />
          <FacultyCards rows={withApplications} showStalled={showStalled} thresholdDays={thresholdDays} />
        </>
      ) : null}
      {withoutApplications.length > 0 ? <EmptyLine rows={withoutApplications} /> : null}
    </div>
  );
}

const COLUMNS: { column: FacultySortColumn | null; label: string }[] = [
  { column: "name", label: "academics.columns.faculty" },
  { column: "applications", label: "figures.applications" },
  { column: "decided", label: "academics.columns.decided" },
  { column: "accepted", label: "figures.accepted" },
  { column: "rate", label: "figures.acceptanceRate" },
  { column: "stalled", label: "stalledColumn" },
  { column: null, label: "academics.columns.topProgram" },
];

function useStalledLabel(thresholdDays: number | undefined) {
  const t = useTranslations("admin.deanReports");
  const countText = useCountText();
  return t.rich("stalledColumn", { days: thresholdDays === undefined ? DASH : richValue(countText("days", thresholdDays)), n: isolate });
}

function FacultiesTable({
  rows,
  sort,
  onSort,
  showStalled,
  thresholdDays,
}: {
  rows: DeanFacultySummary[];
  sort: FacultySort;
  onSort: (sort: FacultySort) => void;
  showStalled: boolean;
  thresholdDays: number | undefined;
}) {
  const t = useTranslations("admin.deanReports");
  const stalledLabel = useStalledLabel(thresholdDays);
  const countLabel = useCountLabel();
  const stalledText = t("stalledColumn", { days: thresholdDays === undefined ? DASH : countLabel("days", thresholdDays) });
  const columns = COLUMNS.filter((column) => showStalled || column.column !== "stalled");

  return (
    <div className="hidden min-w-0 overflow-x-auto rounded-xl border border-border bg-card card-shadow md:block">
      <table data-faculties className="hidden w-full text-sm md:table">
        <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
          <tr>
            {columns.map(({ column, label }) => {
              const text: ReactNode = column === "stalled" ? stalledLabel : t(label);
              if (column === null) {
                return (
                  <th key={label} scope="col" className="px-4 py-3 text-start font-medium">
                    {text}
                  </th>
                );
              }
              const active = sort.column === column;
              const next: FacultySort = active
                ? { column, direction: sort.direction === "asc" ? "desc" : "asc" }
                : { column, direction: column === "name" ? "asc" : "desc" };
              return (
                <th
                  key={label}
                  scope="col"
                  aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
                  className="px-4 py-3 text-start font-medium"
                >
                  <button
                    type="button"
                    onClick={() => onSort(next)}
                    className={cn("inline-flex items-center gap-1 text-start hover:text-primary", active && "font-semibold text-foreground")}
                  >
                    {text}
                    <span aria-hidden>{active ? (sort.direction === "asc" ? "▲" : "▼") : ""}</span>
                    <span className="sr-only">
                      {" "}
                      {t("sortBy", { column: column === "stalled" ? stalledText : t(label) })}
                      {active ? ` ${t(sort.direction === "asc" ? "sortAscending" : "sortDescending")}` : ""}
                    </span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <FacultyRow key={row.faculty_id} row={row} showStalled={showStalled} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FacultyName({ row }: { row: DeanFacultySummary }) {
  const t = useTranslations("admin.deanReports");
  const locale = useLocale();
  const localName = useLocalName();
  const name = localName(row.label, row.label_ar);
  return (
    <>
      <Link
        href={facultyReportHref(locale, row.faculty_id)}
        aria-label={t("academics.openFaculty", { name })}
        className="break-words font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline"
      >
        {name}
      </Link>
      {!row.is_active ? <span className="ms-2 text-xs text-muted-foreground">{t("academics.inactive")}</span> : null}
    </>
  );
}

/** Count first, then the percentage, the bar on an absolute 0–100 scale, the share of all applications and any voided acceptance. */
function RateCell({ row }: { row: DeanFacultySummary }) {
  const tFigures = useTranslations("admin.deanReports.figures");
  const rateText = useRateText();
  const { acceptance_rate: rate, progress_rate: progress } = row;
  // An older server: its counts are out of all applications, so the percentage stands alone rather than mislabelled.
  if (!progress) return <bdi className="font-semibold text-foreground">{rateText(rate.rate)}</bdi>;

  return (
    <div className="flex min-w-[10rem] flex-col gap-1">
      <RateCount rate={rate} />
      {rate.rate === null ? null : (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div role="img" aria-label={tFigures("rateBar", { rate: rateText(rate.rate) })} className="h-full rounded-full bg-primary" style={{ width: `${rate.rate}%` }} />
        </div>
      )}
      <span data-progress-rate className="text-[0.6875rem] text-muted-foreground">
        <bdi>{rateText(progress.rate)}</bdi> <bdi>{tFigures("ofAll", { accepted: progress.numerator, total: progress.denominator })}</bdi>
      </span>
      <CancelledAcceptances count={row.cancelled_acceptances} />
    </div>
  );
}

function TopProgram({ row }: { row: DeanFacultySummary }) {
  const t = useTranslations("admin.deanReports");
  const localName = useLocalName();
  if (!row.top_program) return <>{DASH}</>;
  return (
    <>{t("academics.topProgramValue", { name: localName(row.top_program.label, row.top_program.label_ar), count: row.top_program.applications })}</>
  );
}

function FacultyRow({ row, showStalled }: { row: DeanFacultySummary; showStalled: boolean }) {
  const format = useFormatter();
  const number = "px-4 py-3 align-top text-base font-bold tabular-nums text-foreground";
  return (
    <tr data-faculty={row.faculty_id} className="hover:bg-muted/40">
      <th scope="row" className="px-4 py-3 text-start align-top font-normal">
        <FacultyName row={row} />
      </th>
      <td data-figure="applications" className={number}>{format.number(row.applications)}</td>
      <td data-figure="decided" className={number}>{format.number(row.acceptance_rate.denominator)}</td>
      <td data-figure="accepted" className={number}>{format.number(row.accepted)}</td>
      <td data-figure="rate" className="px-4 py-3 align-top">
        <RateCell row={row} />
      </td>
      {showStalled ? (
        <td data-figure="stalled" className={cn(number, (row.stalled ?? 0) > 0 && "text-destructive")}>
          {format.number(row.stalled ?? 0)}
        </td>
      ) : null}
      <td data-figure="topProgram" className="px-4 py-3 align-top text-muted-foreground">
        <TopProgram row={row} />
      </td>
    </tr>
  );
}

/** On a phone: one card per faculty, the same figures as the table row, label before value. */
function FacultyCards({ rows, showStalled, thresholdDays }: { rows: DeanFacultySummary[]; showStalled: boolean; thresholdDays: number | undefined }) {
  const t = useTranslations("admin.deanReports");
  const format = useFormatter();
  const stalledLabel = useStalledLabel(thresholdDays);

  return (
    <ul data-faculty-cards className="flex flex-col gap-3 md:hidden">
      {rows.map((row) => {
        const figures: { key: string; label: ReactNode; value: ReactNode; wide?: boolean }[] = [
          { key: "applications", label: t("figures.applications"), value: format.number(row.applications) },
          { key: "decided", label: t("academics.columns.decided"), value: format.number(row.acceptance_rate.denominator) },
          { key: "accepted", label: t("figures.accepted"), value: format.number(row.accepted) },
          ...(showStalled ? [{ key: "stalled", label: stalledLabel, value: format.number(row.stalled ?? 0) }] : []),
          { key: "rate", label: t("figures.acceptanceRate"), value: <RateCell row={row} />, wide: true },
          { key: "topProgram", label: t("academics.columns.topProgram"), value: <TopProgram row={row} />, wide: true },
        ];
        return (
          <li key={row.faculty_id} data-faculty-card={row.faculty_id} className="min-w-0 rounded-xl border border-border bg-card card-shadow">
            <div className="border-b border-border px-4 py-3 text-base">
              <FacultyName row={row} />
            </div>
            <dl className="grid grid-cols-2 gap-px bg-border">
              {figures.map((figure) => (
                <div key={figure.key} data-figure={figure.key} className={cn("min-w-0 bg-card px-4 py-3", figure.wide && "col-span-2")}>
                  <dt className="text-xs text-muted-foreground">{figure.label}</dt>
                  <dd className={cn("mt-1", typeof figure.value === "string" ? "text-xl font-bold tabular-nums text-foreground" : "text-sm")}>{figure.value}</dd>
                </div>
              ))}
            </dl>
          </li>
        );
      })}
    </ul>
  );
}

/** Every faculty without applications on one line, linked, in the backend's order; an inactive one is marked. */
function EmptyLine({ rows }: { rows: DeanFacultySummary[] }) {
  const t = useTranslations("admin.deanReports");
  const locale = useLocale();
  const localName = useLocalName();
  const names = (
    <>
      {rows.map((row, index) => (
        <Fragment key={row.faculty_id}>
          {index > 0 ? (locale === "ar" ? "، " : ", ") : null}
          <Link href={facultyReportHref(locale, row.faculty_id)} className="underline-offset-4 hover:text-primary hover:underline">
            {localName(row.label, row.label_ar)}
          </Link>
          {!row.is_active ? ` (${t("academics.inactive")})` : null}
        </Fragment>
      ))}
    </>
  );
  return (
    <p data-empty-line className="text-sm text-muted-foreground">
      {t.rich("academics.emptyLine", { count: rows.length, names: richValue(names), n: isolate })}
    </p>
  );
}
