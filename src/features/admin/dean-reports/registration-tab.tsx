"use client";

import { useFormatter, useTranslations } from "next-intl";
import { ErrorState } from "@/components/common/error-state";
import { useDeanRegistrationQuery } from "@/hooks/queries/use-dean-reports-queries";
import type { DeanRegistrationReport } from "@/services/dean-reports.service";
import { BarList, ChartCard, ColumnChart, ShowAsTable, type ChartDatum } from "./charts";
import { CountTable } from "./dean-statistics";
import { registrationSeries } from "./registration-series";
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
  if (isPending) {
    return (
      <p role="status" className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        {t("loading")}
      </p>
    );
  }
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

export function RegistrationCharts({ report }: { report: DeanRegistrationReport }) {
  const t = useTranslations("admin.deanReports.registration");
  const format = useFormatter();
  const weekdays = useWeekdayNames();
  const { funnel } = report;

  const datum = (key: string, label: string, value: number, text = String(value)): ChartDatum => ({ key, label, value, text });

  const steps = FUNNEL.map((key, index) => {
    const previous = index === 0 ? 0 : funnel[FUNNEL[index - 1]];
    const share = previous > 0 ? format.number(funnel[key] / previous, { style: "percent", maximumFractionDigits: 1 }) : null;
    return datum(
      key,
      t(`funnel.${key}`),
      funnel[key],
      share === null ? String(funnel[key]) : t("funnel.step", { count: String(funnel[key]), share }),
    );
  });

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
        {funnel.students_registered === 0 ? (
          <Empty text={t("funnel.empty")} />
        ) : (
          <>
            <BarList data={steps} keepOrder />
            <Table heading={t("funnel.stage")} rows={steps} />
          </>
        )}
      </ChartCard>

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
    </div>
  );
}
