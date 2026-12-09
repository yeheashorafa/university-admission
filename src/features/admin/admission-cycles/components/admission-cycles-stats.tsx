"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { CalendarCheck2, CalendarPlus, CalendarX2, ClipboardList } from "lucide-react";
import type { AdmissionCycleStatus } from "../data/admission-cycles.data";

type AdmissionCyclesStatsProps = {
  rows: { status: AdmissionCycleStatus; applicationsCount: number }[];
};

export function AdmissionCyclesStats({ rows }: AdmissionCyclesStatsProps) {
  const t = useTranslations("admin.admissionCycles.stats");

  const stats = useMemo(
    () => [
      {
        key: "openCycles",
        icon: CalendarCheck2,
        value: rows.filter((row) => row.status === "open").length,
      },
      {
        key: "upcomingCycles",
        icon: CalendarPlus,
        value: rows.filter((row) => row.status === "upcoming").length,
      },
      {
        key: "closedCycles",
        icon: CalendarX2,
        value: rows.filter((row) => row.status === "closed").length,
      },
      {
        key: "totalApplications",
        icon: ClipboardList,
        value: rows.reduce((sum, row) => sum + row.applicationsCount, 0),
      },
    ],
    [rows]
  );

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map(({ key, icon: Icon, value }) => (
        <article
          key={key}
          className="rounded-xl border border-border bg-card p-5 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]"
        >
          <div className="mb-5 flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="size-6" />
          </div>
          <p className="text-sm font-medium text-muted-foreground">{t(key)}</p>
          <p className="mt-1 text-3xl font-bold text-primary">
            {value.toLocaleString()}
          </p>
        </article>
      ))}
    </section>
  );
}
