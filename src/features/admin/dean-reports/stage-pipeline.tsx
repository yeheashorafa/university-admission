"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { ReportLabelCount } from "@/services/admin-reports.service";

/**
 * Stages in reading order (right to left in Arabic). The `open` stages are exactly the in-progress statuses
 * (api.md 3.6.12), so together they add up to the applications in progress; each names who holds it. An open stage
 * can be the bottleneck.
 */
export const PIPELINE_STAGES = [
  { key: "submitted", statuses: ["submitted"], open: true, owner: "employee" },
  { key: "head", statuses: ["forwarded_to_department_head"], open: true, owner: "department_head" },
  { key: "review", statuses: ["under_review"], open: true, owner: "employee" },
  // With the student: the one stop the dean's staff cannot move.
  { key: "returned", statuses: ["returned_for_revision"], open: true, owner: "student" },
  { key: "decision", statuses: ["accepted", "rejected"], open: false, owner: null },
] as const;

export type PipelineStageKey = (typeof PIPELINE_STAGES)[number]["key"];

/** The report only lists statuses that have applications, so a status it leaves out has none. */
export function pipelineCounts(rows: ReportLabelCount[]) {
  return PIPELINE_STAGES.map((stage) => ({
    ...stage,
    count: rows
      .filter((row) => (stage.statuses as readonly string[]).includes(row.label))
      .reduce((sum, row) => sum + row.count, 0),
  }));
}

/** The open stage holding the most applications; on a tie the earlier one. None when all are empty. */
export function findBottleneck(rows: ReportLabelCount[]): PipelineStageKey | null {
  let bottleneck: { key: PipelineStageKey; count: number } | null = null;
  for (const stage of pipelineCounts(rows)) {
    if (stage.open && stage.count > (bottleneck?.count ?? 0)) bottleneck = stage;
  }
  return bottleneck?.key ?? null;
}

export function StagePipeline({ rows, scope }: { rows: ReportLabelCount[] | null; scope: string }) {
  const t = useTranslations("admin.deanReports.pipeline");

  if (!rows) {
    return (
      <p role="alert" className="rounded-xl border border-border bg-card p-5 text-sm font-semibold text-destructive">
        {t("loadError")}
      </p>
    );
  }

  const bottleneck = findBottleneck(rows);

  return (
    <div>
      <ol aria-label={t("label")} className="grid grid-cols-5">
        {pipelineCounts(rows).map((stage) => {
          const isBottleneck = stage.key === bottleneck;
          return (
            <li
              key={stage.key}
              data-stage={stage.key}
              data-bottleneck={isBottleneck || undefined}
              className={cn("border-t-2 px-2 pt-4 sm:px-4", isBottleneck ? "border-primary" : "border-border")}
            >
              {/* Three lines on phones (five columns), so a wrapped label does not push its number below the others. */}
              <p className="min-h-12 text-xs text-muted-foreground sm:min-h-0">{t(stage.key)}</p>
              <p className={cn("mt-2 text-5xl font-semibold tabular-nums", isBottleneck ? "text-primary" : "text-foreground")}>
                {stage.count}
              </p>
              {isBottleneck ? <p className="mt-1 text-xs font-semibold text-accent-foreground">{t("bottleneck")}</p> : null}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">{scope}</p>
    </div>
  );
}
