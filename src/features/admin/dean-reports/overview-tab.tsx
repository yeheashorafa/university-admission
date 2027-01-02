"use client";

import type { ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { ErrorState } from "@/components/common/error-state";
import { StatStrip } from "@/components/common/stat-strip";
import {
  useDeanFacultiesQuery,
  useDeanGenderQuery,
  useDeanRegistrationQuery,
  useDeanStalledQuery,
} from "@/hooks/queries/use-dean-reports-queries";
import { cn } from "@/lib/utils";
import type { DeanGenderReport, DeanResponsible } from "@/services/dean-reports.service";
import { AnswerSentence, useSentence } from "./answer-sentence";
import { counted, emptyFaculties, genderShares, notStartedCount, overviewAnswer, overviewFigures } from "./answer-sentences";
import { useLocalName } from "./dean-figures";
import { Bone, SkeletonStatus } from "./skeletons";

const CARD = "min-w-0 rounded-xl border border-border bg-card p-5 card-shadow";
const HOLDERS: DeanResponsible[] = ["employee", "department_head", "student"];

/**
 * The reports' overview (§2.1): one answer, four figures, what needs attention and the applicants by gender.
 * All time, all cycles. The faculties have their own page, so they are not listed here.
 */
export function DeanReportsOverviewTab() {
  const t = useTranslations("admin.deanReports");
  const registration = useDeanRegistrationQuery();
  const faculties = useDeanFacultiesQuery();
  const stalled = useDeanStalledQuery();

  const sources = [registration, faculties, stalled];
  const parts =
    registration.data && faculties.data && stalled.data
      ? overviewAnswer({
          registered: registration.data.funnel.students_registered,
          ...overviewFigures(faculties.data),
          stalled: stalled.data.stalled_total,
          thresholdDays: stalled.data.threshold_days,
        })
      : null;

  return (
    <div className="flex flex-col gap-6">
      <AnswerSentence
        parts={sources.some((query) => query.isError) ? null : parts}
        isPending={sources.some((query) => query.isPending) && !sources.some((query) => query.isError)}
      />
      <p className="text-sm text-muted-foreground">{t("figures.definitions")}</p>
      <OverviewFigures />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <AttentionBox />
        <GenderCard />
      </div>
    </div>
  );
}

function OverviewFigures() {
  const t = useTranslations("admin.deanReports");
  const format = useFormatter();
  const registration = useDeanRegistrationQuery();
  const faculties = useDeanFacultiesQuery();

  if (registration.isError) return <ErrorState title={t("registration.loadError")} onRetry={() => void registration.refetch()} />;
  if (faculties.isError) return <ErrorState title={t("academics.loadError")} onRetry={() => void faculties.refetch()} />;
  if (!registration.data || !faculties.data) {
    return (
      <SkeletonStatus>
        <div data-skeleton-card className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-4">
          {[0, 1, 2, 3].map((figure) => (
            <div key={figure} className="bg-card px-4 py-3">
              <Bone className="h-4 w-20" />
              <Bone className="mt-2 h-8 w-12" />
              <Bone className="mt-2 h-3 w-24" />
            </div>
          ))}
        </div>
      </SkeletonStatus>
    );
  }

  const sums = overviewFigures(faculties.data);
  const figure = (key: "registered" | "submitted" | "accepted" | "inProgress", value: number) => ({
    key,
    label: t(`overview.figures.${key}`),
    value: format.number(value),
    note: t(`overview.figures.${key}Note`),
  });
  return (
    <StatStrip
      stats={[
        figure("registered", registration.data.funnel.students_registered),
        figure("submitted", sums.submitted),
        figure("accepted", sums.accepted),
        figure("inProgress", sums.inProgress),
      ]}
    />
  );
}

/** Three items, always in this order, each a label and its number. Informational: nothing here is a link. */
function AttentionBox() {
  const tAttention = useTranslations("admin.deanReports.overview.attention");
  const format = useFormatter();
  const localName = useLocalName();
  const sentence = useSentence();
  const registration = useDeanRegistrationQuery();
  const faculties = useDeanFacultiesQuery();
  const stalled = useDeanStalledQuery();
  const sources = [registration, faculties, stalled];

  if (sources.some((query) => query.isError)) {
    return (
      <ErrorState
        title={tAttention("loadError")}
        onRetry={() => sources.filter((query) => query.isError).forEach((query) => void query.refetch())}
      />
    );
  }
  if (!registration.data || !faculties.data || !stalled.data) {
    return (
      <div data-skeleton-card className={CARD}>
        <SkeletonStatus>
          <Bone className="h-6 w-40" />
          {[0, 1, 2].map((row) => (
            <Bone key={row} className="mt-4 h-6 w-full" />
          ))}
        </SkeletonStatus>
      </div>
    );
  }

  const empty = emptyFaculties(faculties.data);
  const notStarted = notStartedCount(registration.data);
  const stalledTotal = stalled.data.stalled_total;
  const allClear = stalledTotal === 0 && notStarted === 0 && empty.length === 0;

  const item = (id: string, label: ReactNode, value: number, detail?: ReactNode) => (
    <li key={id} data-item={id} data-clear={value === 0 || undefined} className="py-3">
      <p className={cn("flex flex-wrap items-baseline gap-x-3 gap-y-1", value === 0 && "text-muted-foreground")}>
        <span className="min-w-0 text-sm">{label}</span>
        <span data-value className={cn("text-xl font-bold tabular-nums", value > 0 && "text-foreground")}>
          {format.number(value)}
        </span>
        {value === 0 ? <span className="text-xs">{tAttention("clear")}</span> : null}
      </p>
      {value > 0 && detail ? <div className="mt-1 text-sm text-muted-foreground">{detail}</div> : null}
    </li>
  );

  return (
    <section data-attention className={CARD}>
      <h2 className="text-base font-semibold text-foreground">{tAttention("title")}</h2>
      {allClear ? (
        <p className="mt-3 text-sm text-muted-foreground">{tAttention("allClear")}</p>
      ) : (
        <ul className="mt-1 divide-y divide-border">
          {item(
            "stalled",
            sentence({ key: "overview.attention.stalled", values: { days: counted("days", stalled.data.threshold_days) } }),
            stalledTotal,
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {HOLDERS.map((holder) => (
                <li key={holder} data-holder={holder} className="flex items-baseline gap-1.5">
                  <span>{tAttention(`stalledAt.${holder}`)}</span>
                  <bdi className="font-semibold tabular-nums text-foreground">{format.number(stalled.data.by_responsible[holder] ?? 0)}</bdi>
                </li>
              ))}
            </ul>,
          )}
          {item("notStarted", tAttention("notStarted"), notStarted)}
          {item(
            "emptyFaculties",
            tAttention("emptyFaculties"),
            empty.length,
            <p data-names>{format.list(empty.map((row) => localName(row.label, row.label_ar)), { type: "conjunction" })}</p>,
          )}
        </ul>
      )}
    </section>
  );
}

const GENDERS = [
  { key: "male", stroke: "stroke-secondary", dot: "bg-secondary" },
  { key: "female", stroke: "stroke-primary", dot: "bg-primary" },
  { key: "unknown", stroke: "stroke-muted-foreground", dot: "bg-muted-foreground" },
] as const;

/** Applicants by the gender on their school record: a ring, then a legend with the count before the share. */
function GenderCard() {
  const t = useTranslations("admin.deanReports");
  const gender = useDeanGenderQuery();

  if (gender.isError) return <ErrorState title={t("overview.gender.loadError")} onRetry={() => void gender.refetch()} />;
  if (gender.isPending) {
    return (
      <div data-skeleton-card className={CARD}>
        <SkeletonStatus>
          <Bone className="h-6 w-40" />
          <Bone className="mx-auto mt-4 size-36 rounded-full" />
        </SkeletonStatus>
      </div>
    );
  }
  // An older server without the report: the card is not shown.
  if (!gender.data) return null;

  return (
    <section data-gender className={CARD}>
      <h2 className="text-base font-semibold text-foreground">{t("overview.gender.title")}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{t("overview.gender.scope")}</p>
      {gender.data.applicants.total === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">{t("overview.gender.empty")}</p>
      ) : (
        <GenderFigures applicants={gender.data.applicants} />
      )}
    </section>
  );
}

function GenderFigures({ applicants }: { applicants: DeanGenderReport["applicants"] }) {
  const t = useTranslations("admin.deanReports");
  const format = useFormatter();
  const shares = genderShares(applicants)!;
  const shareText = (share: number) => format.number(share / 100, { style: "percent", maximumFractionDigits: 1 });
  const shown = GENDERS.filter((row) => row.key !== "unknown" || applicants.unknown > 0);

  // A ring of circumference 100, so each share is its dash length; it starts at the top and runs clockwise.
  const arcs = shown.map((row, index) => ({
    ...row,
    length: shares[row.key],
    start: shown.slice(0, index).reduce((sum, before) => sum + shares[before.key], 0),
  }));

  return (
    <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative size-36 shrink-0">
        <svg
          viewBox="0 0 42 42"
          role="img"
          aria-label={t("overview.gender.chart", { male: applicants.male, female: applicants.female, unknown: applicants.unknown })}
          className="size-full -rotate-90"
        >
          <circle cx="21" cy="21" r="15.9155" fill="none" strokeWidth="6" className="stroke-muted" />
          {arcs.map((arc) =>
            arc.length > 0 ? (
              <circle
                key={arc.key}
                cx="21"
                cy="21"
                r="15.9155"
                fill="none"
                strokeWidth="6"
                className={arc.stroke}
                strokeDasharray={`${arc.length} ${100 - arc.length}`}
                strokeDashoffset={-arc.start}
              />
            ) : null,
          )}
        </svg>
        <p aria-hidden className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tabular-nums text-foreground">{format.number(applicants.total)}</span>
          <span className="text-xs text-muted-foreground">{t("overview.gender.total")}</span>
        </p>
      </div>
      <table className="w-full min-w-0 text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="pb-2 text-start font-medium">{t("gender.heading")}</th>
            <th scope="col" className="pb-2 text-start font-medium">{t("overview.gender.count")}</th>
            <th scope="col" className="pb-2 text-start font-medium">{t("share")}</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((row) => (
            <tr key={row.key} data-gender-row={row.key}>
              <td className="py-1.5">
                <span className="flex items-center gap-2">
                  <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", row.dot)} />
                  <span className="text-foreground">{t(`gender.${row.key}`)}</span>
                </span>
              </td>
              <td className="py-1.5 text-lg font-bold tabular-nums text-foreground">
                <bdi>{format.number(applicants[row.key])}</bdi>
              </td>
              <td className="py-1.5 text-xs text-muted-foreground">
                <bdi>{shareText(shares[row.key])}</bdi>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
