"use client";

import { StatStrip } from "@/components/common/stat-strip";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { AdminProgram } from "../data/admin-programs.data";

type AdminProgramsStatsProps = {
  programs: AdminProgram[];
};

export function AdminProgramsStats({ programs }: AdminProgramsStatsProps) {
  const t = useTranslations("admin");

  const stats = useMemo(() => {
    const totalPrograms = programs.length;
    const activePrograms = programs.filter(
      (program) => program.status === "active"
    ).length;
    const closedPrograms = programs.filter(
      (program) => program.status === "closed"
    ).length;
    const totalCapacity = programs.reduce(
      (sum, program) => sum + program.capacity,
      0
    );

    return [
      {
        key: "totalPrograms",
        value: totalPrograms.toLocaleString(),
      },
      {
        key: "activePrograms",
        value: activePrograms.toLocaleString(),
      },
      {
        key: "closedPrograms",
        value: closedPrograms.toLocaleString(),
      },
      {
        key: "totalCapacity",
        value: totalCapacity.toLocaleString(),
      },
    ];
  }, [programs]);

  return (
    <StatStrip stats={stats.map((stat) => ({ ...stat, label: t(`programs.stats.${stat.key}`) }))} />
  );
}