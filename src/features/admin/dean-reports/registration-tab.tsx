"use client";

import { useTranslations } from "next-intl";
import { ErrorState } from "@/components/common/error-state";
import { useDeanRegistrationQuery } from "@/hooks/queries/use-dean-reports-queries";
import type { DeanFunnelStep, DeanRegistrationReport } from "@/services/dean-reports.service";
import { AdvancedDetails, useRateText } from "./dean-figures";
import { ChartCard, ColumnChart, ShowAsTable, type ChartDatum } from "./charts";
import { CountTable } from "./dean-statistics";
import { registrationSeries } from "./registration-series";
import { RegistrationSkeleton } from "./skeletons";
import { TimeColumns, useWeekdayNames, WeekHeatmap } from "./registration-svg-charts";

const FUNNEL = [
  "students_registered",
  "students_verified",
  "students_with_application",
  "students_submitted",
  "students_accepted",
] as const;
const BUCKETS = ["same_day", "1_3_days", "4_7_days", "over_7_days"] as const;
const METHODS = ["email", "phone", "admin", "unknown"];

export function DeanReportsRegistrationTab() {
  const t = useTranslations("admin.deanReports.registration");
  const { data, isPending, isError, error, refetch } = useDeanRegistrationQuery();

  if (isError) {
    return (
      <ErrorState
        title={t("loadError")}
        description={error instanceof Error ? error.message : String(error)}
        onRetry={() => void refetch()}
      />
    );
  }
  if (isPending) return <RegistrationSkeleton />;
  return <RegistrationCharts report={data} />;
}

function Empty({ text }: { text: string }) {
  return <p data-empty className="px-5 py-8 text-center text-sm text-muted-foreground">{text}</p>;
}

/** A chart's table: one label and one figure per row. */
function Table({ heading, rows }: { heading: string; rows: ChartDatum[] }) {
  const t = useTranslations("admin.deanReports.registration");
  return (
    <ShowAsTable>
      <CountTable
        headings={[heading, t("count")]}
        rows={rows.map((row, index) => ({ key: index, cells: [row.label], count: row.value ?? 0 }))}
      />
    </ShowAsTable>
  );
}

/**
 * The funnel steps as the backend sent them. A backend without funnel_steps gets the same figures worked out here:
 * each step over the step before, one decimal, and no rate over a step of 0.
 */
export function funnelSteps(report: DeanRegistrationReport): DeanFunnelStep[] {
  if (report.funnel_steps?.length) return report.funnel_steps;
  return FUNNEL.map((step, index) => {
    const count = report.funnel[step];
    if (index === 0) return { step, count, rate: null, numerator: count, denominator: null };
    const previous = report.funnel[FUNNEL[index - 1]];
    return { step, count, rate: previous > 0 ? Math.round((count / previous) * 1000) / 10 : null, numerator: count, denominator: previous };
  });
}

/** The funnel as consecutive stages, each with two figures: how many, and their share of the stage before. */
function FunnelStages({ steps }: { steps: DeanFunnelStep[] }) {
  const t = useTranslations("admin.deanReports.registration");
  const rateText = useRateText();

  return (
    <ol data-funnel aria-label={t("funnel.title")} className="grid grid-cols-1 gap-px bg-border sm:grid-cols-5">
      {steps.map((step) => (
        <li key={step.step} data-step={step.step} className="flex min-w-0 flex-col bg-card px-5 py-4">
          <p className="text-sm text-muted-foreground sm:min-h-10">{t(`funnel.${step.step}`)}</p>
          <p data-count className="mt-1 text-3xl font-bold tabular-nums text-foreground">{step.count}</p>
          <p data-rate className="mt-1 text-lg font-semibold tabular-nums text-foreground">
            {step.denominator === null ? t("funnel.start") : rateText(step.rate)}
          </p>
          <p className="text-xs text-muted-foreground">
            {step.denominator === null
              ? t("funnel.startNote")
              : t("funnel.ofPrevious", { numerator: step.numerator, denominator: step.denominator })}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function RegistrationCharts({ report }: { report: DeanRegistrationReport }) {
  const t = useTranslations("admin.deanReports.registration");
  const weekdays = useWeekdayNames();
  const { funnel } = report;

  const datum = (key: string, label: string, value: number, text = String(value)): ChartDatum => ({ key, label, value, text });

  const series = registrationSeries(report.registrations_by_day);
  const periodLabel = (date: string) => (series.weekly ? t("daily.weekOf", { date }) : date);
  const periods = series.points.map((point) => datum(point.date, periodLabel(point.date), point.count));

  const submissions = report.submissions_by_weekday_hour;
  const slots = submissions.map((cell) =>
    datum(`${cell.weekday}-${cell.hour}`, t("heatmap.slot", { day: weekdays[cell.weekday], hour: cell.hour }), cell.count),
  );

  const waits = BUCKETS.map((bucket) =>
    datum(bucket, t(`wait.${bucket}`), report.time_to_first_submission.find((row) => row.bucket === bucket)?.count ?? 0),
  );
  const methods = report.verification_methods.map((row) =>
    datum(row.method, METHODS.includes(row.method) ? t(`methods.${row.method}`) : row.method, row.count),
  );

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">{t("scope")}</p>

      <ChartCard title={t("funnel.title")} description={t("funnel.description")}>
        {funnel.students_registered === 0 ? <Empty text={t("funnel.empty")} /> : <FunnelStages steps={funnelSteps(report)} />}
      </ChartCard>

      <AdvancedDetails>
        <ChartCard title={t("daily.title")} description={series.weekly ? t("daily.weekly") : t("daily.daily")}>
          {series.points.length === 0 ? (
            <Empty text={t("daily.empty")} />
          ) : (
            <>
              <TimeColumns points={series.points} label={(point) => `${periodLabel(point.date)}: ${point.count}`} />
              <Table heading={t("daily.date")} rows={periods} />
            </>
          )}
        </ChartCard>

        <ChartCard title={t("heatmap.title")} description={t("heatmap.description")}>
          {submissions.length === 0 ? (
            <Empty text={t("heatmap.empty")} />
          ) : (
            <>
              <WeekHeatmap cells={submissions} />
              <Table heading={t("heatmap.time")} rows={slots} />
            </>
          )}
        </ChartCard>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <ChartCard title={t("wait.title")} description={t("wait.description")}>
            {waits.every((row) => row.value === 0) ? (
              <Empty text={t("wait.empty")} />
            ) : (
              <>
                <ColumnChart data={waits} />
                <Table heading={t("wait.bucket")} rows={waits} />
              </>
            )}
          </ChartCard>

          <ChartCard title={t("methods.title")} description={t("methods.description")}>
            {methods.length === 0 ? (
              <Empty text={t("methods.empty")} />
            ) : (
              <>
                <ColumnChart data={methods} />
                <Table heading={t("methods.method")} rows={methods} />
              </>
            )}
          </ChartCard>
        </div>

        <div data-idle-drafts className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">{t("drafts.title")}</p>
          <p className="mt-1 text-4xl font-bold tabular-nums text-foreground">{report.idle_drafts_over_7_days}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {report.idle_drafts_over_7_days === 0 ? t("drafts.empty") : t("drafts.description")}
          </p>
        </div>
      </AdvancedDetails>
    </div>
  );
}
