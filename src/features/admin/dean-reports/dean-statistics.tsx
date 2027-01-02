"use client";

import { useLocale, useTranslations } from "next-intl";
import { ErrorState } from "@/components/common/error-state";
import { useDeanDashboardQuery } from "@/hooks/queries/use-dean-queries";
import type { DeanStatistics } from "@/services/dean.service";
import { useCountLabel } from "./dean-figures";
import { BarList, ChartCard as Card, ColumnChart, ShowAsTable } from "./charts";
import { StatisticsSkeleton } from "./skeletons";

/** The dashboard statistics. They are current figures: the date filter does not apply to them. */
export function DeanStatisticsSection() {
  const t = useTranslations("admin.deanReports.statistics");
  const { data, isPending, isError, error, refetch } = useDeanDashboardQuery();

  if (isError) {
    return (
      <ErrorState
        title={t("loadError")}
        description={error instanceof Error ? error.message : String(error)}
        onRetry={() => void refetch()}
      />
    );
  }
  if (isPending) return <StatisticsSkeleton />;
  return <DeanStatisticsCards statistics={data?.statistics} />;
}

function Empty({ text }: { text: string }) {
  return <p className="px-5 py-8 text-center text-sm text-muted-foreground">{text}</p>;
}

function Figures({ items }: { items: { label: string; value: number }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-border bg-muted/40 p-4">
          <dt className="text-xs font-bold text-muted-foreground">{item.label}</dt>
          <dd className="mt-1 text-2xl font-extrabold text-primary">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CountTable({
  headings,
  rows,
}: {
  headings: string[];
  rows: { key: number; cells: string[]; count: number }[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-start">
        <thead className="border-b border-border text-sm text-muted-foreground">
          <tr>
            {headings.map((heading) => (
              <th key={heading} className="px-5 py-4 text-start font-semibold">{heading}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.key}>
              {row.cells.map((cell, index) => (
                <td key={index} className="px-5 py-4 font-semibold text-foreground">{cell}</td>
              ))}
              <td className="px-5 py-4 font-bold text-primary">{row.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DeanStatisticsCards({ statistics }: { statistics: DeanStatistics | null | undefined }) {
  const t = useTranslations("admin.deanReports.statistics");
  const tRoles = useTranslations("admin.roles");
  const locale = useLocale();
  const countLabel = useCountLabel();
  const dayCount = (threshold: number) => countLabel("days", threshold);

  if (!statistics) {
    return (
      <Card title={t("title")}>
        <Empty text={t("unavailable")} />
      </Card>
    );
  }

  const {
    reviewer_workload: workload,
    open_application_age: age,
    rejected_documents_by_type: rejected,
    ai_flagged_applications: flagged,
  } = statistics;

  const reviewers = workload
    ? [...workload]
        .sort((a, b) => b.open_applications - a.open_applications)
        .map((reviewer) => ({
          key: reviewer.user_id,
          cells: [reviewer.name, tRoles.has(reviewer.role) ? tRoles(reviewer.role) : reviewer.role],
          count: reviewer.open_applications,
        }))
    : null;
  // Bands relative to the stalled threshold. The middle one has no range at 3 days or less, so it is not drawn.
  const days = age ? dayCount(age.threshold_days) : "";
  const buckets = age
    ? [
        { label: t("age.under3"), value: age.under_3_days },
        ...(age.threshold_days > 3 ? [{ label: t("age.from3to7", { days }), value: age.from_3_days_to_threshold }] : []),
        { label: t("age.over7", { days }), value: age.over_threshold },
        ...(age.unknown > 0 ? [{ label: t("age.unknown"), value: age.unknown }] : []),
      ]
    : null;
  const documents = rejected
    ? [...rejected]
        .sort((a, b) => b.count - a.count)
        .map((type) => ({
          key: type.document_type_id,
          cells: [(locale === "ar" && type.label_ar) || type.label || type.name],
          count: type.count,
        }))
    : null;

  return (
    <>
      <p className="text-sm font-semibold text-muted-foreground">{t("scope")}</p>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card title={t("workload.title")}>
          {!reviewers ? (
            <Empty text={t("unavailable")} />
          ) : reviewers.length === 0 ? (
            <Empty text={t("workload.empty")} />
          ) : (
            <>
              <BarList
                data={reviewers.map((row) => ({
                  key: String(row.key),
                  label: `${row.cells[0]} (${row.cells[1]})`,
                  value: row.count,
                  text: String(row.count),
                }))}
              />
              <ShowAsTable>
                <CountTable headings={[t("workload.name"), t("workload.role"), t("workload.open")]} rows={reviewers} />
              </ShowAsTable>
            </>
          )}
        </Card>

        <Card title={t("age.title")} note={t("age.note")}>
          {!buckets ? (
            <Empty text={t("unavailable")} />
          ) : (
            <>
              <ColumnChart data={buckets.map((item) => ({ ...item, key: item.label, text: String(item.value) }))} />
              <ShowAsTable>
                <CountTable
                  headings={[t("age.bucket"), t("age.count")]}
                  rows={buckets.map((item, index) => ({ key: index, cells: [item.label], count: item.value }))}
                />
              </ShowAsTable>
            </>
          )}
        </Card>

        <Card title={t("rejected.title")} note={t("rejected.note")}>
          {!documents ? (
            <Empty text={t("unavailable")} />
          ) : documents.length === 0 ? (
            <Empty text={t("rejected.empty")} />
          ) : (
            <>
              <BarList
                data={documents.map((row) => ({
                  key: String(row.key),
                  label: row.cells[0],
                  value: row.count,
                  text: String(row.count),
                }))}
              />
              <ShowAsTable>
                <CountTable headings={[t("rejected.type"), t("rejected.count")]} rows={documents} />
              </ShowAsTable>
            </>
          )}
        </Card>

        <Card title={t("ai.title")} note={t("ai.note")}>
          {!flagged ? (
            <Empty text={t("unavailable")} />
          ) : (
            <Figures
              items={[
                { label: t("ai.flagged"), value: flagged.flagged },
                { label: t("ai.manual"), value: flagged.pending_manual_review },
                { label: t("ai.total"), value: flagged.total },
              ]}
            />
          )}
        </Card>
      </div>
    </>
  );
}
