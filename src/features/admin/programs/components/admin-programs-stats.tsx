"use client";

import { StatStrip } from "@/components/common/stat-strip";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { AdminProgram } from "../data/admin-programs.data";

type AdminProgramsStatsProps = {
  programs: AdminProgram[];
  /** The server total; the other figures count the page shown. */
  total: number;
};

export function AdminProgramsStats({ programs, total }: AdminProgramsStatsProps) {
  const t = useTranslations("admin");

  const stats = useMemo(() => {
    const activePrograms = programs.filter(
      (program) => program.status === "active"
    ).length;
    const closedPrograms = programs.filter(
      (program) => program.status === "closed"
    ).length;

    return [
      {
        key: "totalPrograms",
        value: total.toLocaleString(),
      },
      {
        key: "activePrograms",
        value: activePrograms.toLocaleString(),
      },
      {
        key: "closedPrograms",
        value: closedPrograms.toLocaleString(),
      },
    ];
  }, [programs, total]);

  return (
    <StatStrip
      stats={stats.map((stat) => ({
        ...stat,
        label: t(`programs.stats.${stat.key}`),
        note: stat.key === "totalPrograms" ? undefined : t("applications.pageScopedBadge"),
      }))}
    />
  );
}