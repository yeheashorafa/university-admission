"use client";

import { StatStrip } from "@/components/common/stat-strip";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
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
        value: rows.filter((row) => row.status === "open").length,
      },
      {
        key: "upcomingCycles",
        value: rows.filter((row) => row.status === "upcoming").length,
      },
      {
        key: "closedCycles",
        value: rows.filter((row) => row.status === "closed").length,
      },
      {
        key: "totalApplications",
        value: rows.reduce((sum, row) => sum + row.applicationsCount, 0),
      },
    ],
    [rows]
  );

  return (
    <StatStrip stats={stats.map((stat) => ({ ...stat, label: t(stat.key), value: stat.value.toLocaleString() }))} />
  );
}
