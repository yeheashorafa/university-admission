"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ErrorState } from "@/components/common/error-state";
import { routes, withLocale } from "@/constants/routes";
import { isAdmissionDean } from "@/constants/roles";
import { richValue, useCountText } from "@/features/admin/dean-reports/dean-figures";
import { OutcomeBar } from "@/features/admin/dean-reports/outcome-bar";
import { Bone, PipelineSkeleton, SkeletonStatus } from "@/features/admin/dean-reports/skeletons";
import { pipelineCounts, StagePipeline } from "@/features/admin/dean-reports/stage-pipeline";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import { useDeanDashboardQuery } from "@/hooks/queries/use-dean-queries";
import { cn } from "@/lib/utils";
import { getDeanReportByStatus } from "@/services/dean-reports.service";

/** The site's card surface; the dashboard's blocks have no title of their own, so DashboardCardShell does not fit. */
const CARD = "rounded-xl border border-border bg-card p-5 card-shadow";

const count = (value: unknown) => (typeof value === "number" ? value.toLocaleString() : null);

export function DeanDashboard() {
  const t = useTranslations("admin.deanDashboard");
  const tKpi = useTranslations("admin.deanKpi");
  const tStage = useTranslations("admin.deanReports.pipeline");
  const tOwner = useTranslations("admin.deanReports.overview.attention.stalledAt");
  const locale = useLocale();
  const countText = useCountText();
  const { token, role, isHydrated } = useCurrentAuth();
  const dashboard = useDeanDashboardQuery();
  const stages = useQuery({
    queryKey: ["admissionDean", "byStatus", "all"],
    queryFn: () => getDeanReportByStatus(),
    enabled: Boolean(isHydrated && token && isAdmissionDean(role)),
    retry: false,
  });

  const stats = dashboard.data?.statistics;
  // The shared stalled definition (api.md 3.6.12): every status in progress, the threshold from the server.
  const age = stats?.open_application_age;
  const overdue = age?.over_threshold;
  const rows = stages.data ?? null;
  // Stages that wait on a member of staff. The final decision waits on no one.
  const waiting = rows ? pipelineCounts(rows).filter((stage) => stage.open && stage.count > 0) : [];
  const followUp = withLocale(locale, routes.adminDeanReportsPerformance);

  const facts = [
    { id: "total", value: count(stats?.counted_applications), note: t("totalScope") },
    { id: "accepted", value: count(stats?.accepted_applications), note: t("sinceStart") },
    { id: "rejected", value: count(stats?.rejected_applications), note: t("sinceStart") },
  ] as const;
  const details = [
    // The stage report carries this figure; it is listed here only when that report is unavailable.
    { id: "review", value: rows ? null : count(stats?.under_review_applications) },
    { id: "pending", value: count(stats?.pending_applications) },
    { id: "returned", value: count(stats?.returned_for_revision_applications) },
    { id: "programs", value: count(stats?.total_programs) },
    { id: "faculties", value: count(stats?.total_faculties) },
    { id: "students", value: count(stats?.total_students) },
    { id: "users", value: count(stats?.total_users) },
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-foreground md:text-3xl">{t("title")}</h1>

      <div data-zone="action" className="flex flex-col gap-6">
        {stages.isError ? (
          <ErrorState title={t("stagesError")} onRetry={() => void stages.refetch()} />
        ) : (
          <div data-card="stages" className={CARD}>
            {stages.isPending ? (
              <SkeletonStatus>
                <PipelineSkeleton />
              </SkeletonStatus>
            ) : (
              <StagePipeline rows={rows} scope={t("stagesScope")} />
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {dashboard.isError ? (
            <div className="lg:col-span-2">
              <ErrorState title={t("error")} onRetry={() => void dashboard.refetch()} />
            </div>
          ) : dashboard.isPending ? (
            <div data-card="overdue" className={cn(CARD, "lg:col-span-2")}>
              <SkeletonStatus>
                <Bone className="h-6 w-48 max-w-full" />
                <Bone className="mt-2 h-[72px] w-20" />
                <Bone className="mt-2 h-5 w-56 max-w-full" />
              </SkeletonStatus>
            </div>
          ) : (
            <div data-overdue data-card="overdue" className={cn(CARD, "lg:col-span-2")}>
              <p className="text-base font-semibold text-foreground">{t.rich("overdue", { days: age ? richValue(countText("days", age.threshold_days)) : "—" })}</p>
              <p className={cn("text-7xl font-bold tabular-nums", overdue ? "text-destructive" : "text-foreground")}>
                {count(overdue) ?? "—"}
              </p>
              <p className="text-sm text-muted-foreground">
                {count(overdue) !== null ? t("overdueScope") : t("missing")}
              </p>
            </div>
          )}

          {stages.isPending && (
            <div data-card="waiting" className={cn(CARD, "lg:col-span-3")}>
              <SkeletonStatus>
                <Bone className="h-6 w-40" />
                <div className="mt-2 divide-y divide-border">
                  {[0, 1, 2].map((row) => (
                    <div key={row} className="py-3">
                      <Bone className="h-7 w-full" />
                    </div>
                  ))}
                </div>
              </SkeletonStatus>
            </div>
          )}

          {rows && (
            <div data-card="waiting" className={cn(CARD, "lg:col-span-3")}>
              <h2 className="text-base font-semibold text-foreground">{t("waiting")}</h2>
              {waiting.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">{t("nothingWaiting")}</p>
              ) : (
                <ul className="mt-2 divide-y divide-border">
                  {waiting.map((stage) => (
                    <li key={stage.key} data-waiting={stage.key}>
                      <Link href={followUp} className="flex items-baseline justify-between gap-4 py-3 hover:bg-muted">
                        <span className="flex min-w-0 flex-col">
                          <span className="text-sm text-foreground">{tStage(stage.key)}</span>
                          {stage.owner ? <span className="text-xs text-muted-foreground">{tOwner(stage.owner)}</span> : null}
                        </span>
                        <span className="flex items-baseline gap-4">
                          <span className="text-lg font-bold tabular-nums text-foreground">{stage.count.toLocaleString()}</span>
                          <span className="text-sm font-semibold text-accent-foreground underline underline-offset-4">
                            {t("follow")}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {dashboard.isPending && (
        <div data-card="information" className={CARD}>
          <SkeletonStatus>
            <div className="grid grid-cols-3 gap-3 sm:gap-8">
              {[0, 1, 2].map((fact) => (
                <div key={fact}>
                  <Bone className="h-5 w-24" />
                  <Bone className="h-10 w-16" />
                  <Bone className="h-4 w-20" />
                </div>
              ))}
            </div>
            <div className="mt-5 border-t border-border pt-4">
              <Bone className="h-5 w-full" />
            </div>
          </SkeletonStatus>
        </div>
      )}

      {stats && (
        <div data-zone="information" data-card="information" className={CARD}>
          <dl className="grid grid-cols-3 gap-3 sm:gap-8">
            {facts.map((fact) =>
              fact.value === null ? null : (
                <div key={fact.id}>
                  <dt className="text-sm text-muted-foreground">{tKpi(fact.id)}</dt>
                  <dd className="text-3xl font-bold tabular-nums text-foreground sm:text-4xl">{fact.value}</dd>
                  <dd className="text-xs text-muted-foreground">{fact.note}</dd>
                </div>
              ),
            )}
          </dl>
          {rows?.length ? (
            <div className="mt-5 border-t border-border pt-4">
              <OutcomeBar rows={rows} />
            </div>
          ) : null}
          <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 border-t border-border pt-4 text-sm">
            {details.map((item) =>
              item.value === null ? null : (
                <div key={item.id} className="flex gap-2">
                  <dt className="text-muted-foreground">{tKpi(item.id)}</dt>
                  <dd className="font-semibold tabular-nums text-foreground">{item.value}</dd>
                </div>
              ),
            )}
          </dl>
        </div>
      )}
    </div>
  );
}
