"use client";

import { useLocale, useTranslations } from "next-intl";
import { BarChart3, Clock } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { StatStrip } from "@/components/common/stat-strip";
import { useDeanStalledQuery } from "@/hooks/queries/use-dean-reports-queries";
import { formatDurationMinutes } from "@/lib/datetime";
import type { DeanResponsible, DeanStalledReport } from "@/services/dean-reports.service";
import { AdvancedDetails } from "./dean-figures";
import { DeanReportsDataGate } from "./dean-reports-data";
import { DeanStatisticsSection } from "./dean-statistics";
import { KpiCard } from "./kpi-card";
import { Bone, PerformanceSkeleton, SkeletonStatus } from "./skeletons";
import { TimeInStatusChart } from "./time-in-status-chart";

export const RESPONSIBLE: readonly DeanResponsible[] = ["employee", "department_head", "student"];

/** Where work is stuck: three figures up front, the stage details closed below them. */
export function DeanReportsPerformanceTab() {
  return (
    <div className="flex flex-col gap-6">
      <StalledFigures />
      <AdvancedDetails>
        <StageDetails />
        <ReviewFigures />
        <DeanStatisticsSection />
      </AdvancedDetails>
    </div>
  );
}

function StalledFigures() {
  const t = useTranslations("admin.deanReports.performance");
  const { data, isPending, isError, error, refetch } = useDeanStalledQuery();

  if (isError) {
    return (
      <ErrorState
        title={t("loadError")}
        description={error instanceof Error ? error.message : String(error)}
        onRetry={() => void refetch()}
      />
    );
  }
  if (isPending) return <StalledSkeleton />;

  return (
    <div className="flex flex-col gap-2">
      <StatStrip
        stats={RESPONSIBLE.map((responsible) => ({
          key: responsible,
          label: t(`stalled.${responsible}`),
          value: data.by_responsible[responsible],
        }))}
      />
      <p className="text-sm text-muted-foreground">
        {t("scope", { days: data.threshold_days, stalled: data.stalled_total, open: data.open_total })}
        {data.unknown_since > 0 ? ` ${t("unknown", { count: data.unknown_since })}` : null}
      </p>
    </div>
  );
}

/** Each in-progress status: who acts next, how many are open and how many of them are stalled. */
function StageDetails() {
  const { data } = useDeanStalledQuery();
  if (!data) return null;
  return <StageTable report={data} />;
}

export function StageTable({ report }: { report: DeanStalledReport }) {
  const t = useTranslations("admin.deanReports.performance");
  const tStatus = useTranslations("admin.applicationWorkflow.statuses");
  const statusText = (status: string) => (tStatus.has(status) ? tStatus(status) : status);

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-card card-shadow">
      <h2 className="border-b border-border px-5 py-4 text-base font-semibold text-foreground">{t("stages.title")}</h2>
      <div className="overflow-x-auto">
        <table data-stages className="w-full min-w-[32rem] border-collapse text-start text-sm">
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              {(["status", "responsible", "open", "stalled"] as const).map((heading) => (
                <th key={heading} scope="col" className="px-4 py-3 text-start font-semibold sm:px-5">
                  {t(`stages.${heading}`, { days: report.threshold_days })}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {report.by_status.map((row) => (
              <tr key={row.status} data-status={row.status}>
                <td className="px-4 py-3 font-semibold text-foreground sm:px-5">{statusText(row.status)}</td>
                <td className="px-4 py-3 text-foreground sm:px-5">{t(`responsible.${row.responsible}`)}</td>
                <td className="px-4 py-3 tabular-nums text-foreground sm:px-5">{row.open}</td>
                <td className="px-4 py-3 tabular-nums text-foreground sm:px-5">{row.stalled}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Upload volume, the average review time and the time each status takes. */
function ReviewFigures() {
  const messagesT = useTranslations();
  const locale = useLocale();

  return (
    <DeanReportsDataGate skeleton={<PerformanceSkeleton />}>
      {(reports) => {
        const totalUploads = Array.isArray(reports.uploadVolume)
          ? reports.uploadVolume.reduce((acc, curr) => acc + curr.count, 0)
          : null;
        const reviewMinutes = reports.timeInStatus?.find(
          (item) => item.label === "under_review"
        )?.average_minutes;
        const avgMinutesInReview = reviewMinutes == null ? null : Math.round(reviewMinutes);

        return (
          <>
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <KpiCard
                title={messagesT("admin.deanReports.page.span1")}
                icon={<BarChart3 className="size-5" />}
                iconClassName="bg-secondary/10 text-secondary"
                value={totalUploads ?? messagesT("profile.unavailable")}
                valueClassName="text-foreground"
                caption={messagesT("admin.deanReports.page.p4")}
              />
              <KpiCard
                title={messagesT("admin.deanReports.page.span2")}
                icon={<Clock className="size-5" />}
                iconClassName="bg-accent text-accent-foreground"
                value={
                  avgMinutesInReview !== null
                    ? formatDurationMinutes(avgMinutesInReview, locale)
                    : messagesT("profile.unavailable")
                }
                valueClassName="text-foreground"
                caption={messagesT("admin.deanReports.page.p6")}
              />
            </section>
            <TimeInStatusChart rows={reports.timeInStatus} />
          </>
        );
      }}
    </DeanReportsDataGate>
  );
}

/** The three stalled figures and their scope line. */
export function StalledSkeleton() {
  return (
    <SkeletonStatus className="flex flex-col gap-2">
      <div data-skeleton-card className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border bg-border">
        {RESPONSIBLE.map((responsible) => (
          <div key={responsible} className="bg-card px-4 py-3">
            <Bone className="h-4 w-20" />
            <Bone className="mt-2 h-8 w-12" />
          </div>
        ))}
      </div>
      <Bone className="h-5 w-96 max-w-full" />
    </SkeletonStatus>
  );
}
