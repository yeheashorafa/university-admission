"use client";

import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ClipboardList,
  Clock3,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { buildAdminReportsAnalytics } from "../utils/admin-reports-analytics";

type ReportsStatsProps = {
  analytics: ReturnType<typeof buildAdminReportsAnalytics>;
  /** Scope of the counts taken from the status report, and of those counted from the applications list. */
  scopes: { report: string; all: string };
};

export function ReportsStats({ analytics, scopes }: ReportsStatsProps) {
  const t = useTranslations("reports");

  const stats = [
    {
      key: "total",
      value: analytics.totalApplications,
      scope: scopes.report,
      icon: ClipboardList,
    },
    {
      key: "accepted",
      value: analytics.acceptedApplications,
      scope: scopes.report,
      icon: CheckCircle2,
    },
    {
      key: "pendingReview",
      value: analytics.pendingReviewApplications,
      scope: scopes.report,
      icon: Clock3,
    },
    {
      key: "rejected",
      value: analytics.rejectedApplications,
      scope: scopes.report,
      icon: XCircle,
    },
    {
      key: "aiFailed",
      value: analytics.aiFailedApplications,
      scope: scopes.all,
      icon: AlertTriangle,
    },
    {
      key: "averageAi",
      value: analytics.averageAiConfidence,
      scope: scopes.all,
      icon: Bot,
    },
  ] as const;

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <article
            key={stat.key}
            className="rounded-[24px] border border-border bg-card p-5 shadow-[0px_12px_35px_rgba(118,188,33,0.06)]"
          >
            <div className="mb-5 flex size-12 items-center justify-center rounded-[18px] bg-primary/10 text-primary">
              <Icon className="size-6" />
            </div>

            <p className="text-sm font-medium text-muted-foreground">
              {t(`cards.${stat.key}.label`)}
            </p>

            <p
              className={cn(
                "mt-2 font-extrabold text-primary",
                stat.value === null ? "text-xl leading-9" : "text-3xl"
              )}
            >
              {stat.value ?? t("cards.averageAi.empty")}
            </p>

            <p className="mt-1 text-xs font-semibold text-muted-foreground">{stat.scope}</p>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {t(`cards.${stat.key}.description`)}
            </p>
          </article>
        );
      })}
    </section>
  );
}