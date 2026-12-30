"use client";

import { useFormatter, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { ReportLabelCount } from "@/services/admin-reports.service";

/* Accepted and rejected never touch: green and red side by side are hard to tell apart for some readers. */
const GROUPS = [
  { key: "accepted", statuses: ["accepted"], fill: "bg-primary" },
  { key: "inProgress", statuses: ["submitted", "under_review", "forwarded_to_department_head", "returned_for_revision"], fill: "bg-secondary" },
  { key: "rejected", statuses: ["rejected"], fill: "bg-destructive" },
  { key: "notSent", statuses: ["draft", "cancelled"], fill: "bg-muted-foreground/40" },
] as const;

export function outcomeGroups(rows: ReportLabelCount[]) {
  return GROUPS.map((group) => ({
    key: group.key,
    fill: group.fill,
    count: rows
      .filter((row) => (group.statuses as readonly string[]).includes(row.label))
      .reduce((sum, row) => sum + row.count, 0),
  }));
}

/** Where every application ended up, as one bar with its figures written beside it. */
export function OutcomeBar({ rows }: { rows: ReportLabelCount[] }) {
  const t = useTranslations("admin.deanReports.outcome");
  const format = useFormatter();
  const groups = outcomeGroups(rows);
  const total = groups.reduce((sum, group) => sum + group.count, 0);
  if (total === 0) return null;

  return (
    <div data-outcome>
      <p className="text-base font-semibold text-foreground">{t("title")}</p>
      <div aria-hidden="true" className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full">
        {groups.map((group) =>
          group.count ? <div key={group.key} className={group.fill} style={{ flexGrow: group.count }} /> : null,
        )}
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {groups.map((group) => (
          <div key={group.key} className="min-w-0">
            <dt className="flex items-center gap-2 text-xs text-muted-foreground">
              <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-sm", group.fill)} />
              {t(group.key)}
            </dt>
            <dd className="mt-1 flex items-baseline gap-2 tabular-nums">
              <span className="text-xl font-bold text-foreground">{group.count}</span>
              <span className="text-xs text-muted-foreground">
                {format.number(group.count / total, { style: "percent", maximumFractionDigits: 1 })}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
