"use client";

import { useLocale, useTranslations } from "next-intl";
import { BarChart3, Clock } from "lucide-react";
import { formatDurationMinutes } from "@/lib/datetime";
import { DeanReportsDataGate } from "./dean-reports-data";
import { PerformanceSkeleton } from "./skeletons";
import { DeanStatisticsSection } from "./dean-statistics";
import { KpiCard } from "./kpi-card";
import { TimeInStatusChart } from "./time-in-status-chart";

export function DeanReportsPerformanceTab() {
  const messagesT = useTranslations();
  const locale = useLocale();

  return (
    <>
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
      <DeanStatisticsSection />
    </>
  );
}
