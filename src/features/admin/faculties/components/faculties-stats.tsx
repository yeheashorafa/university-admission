"use client";

import { StatStrip } from "@/components/common/stat-strip";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { Faculty } from "../data/faculties.data";

type FacultiesStatsProps = {
  faculties: Faculty[];
};

export function FacultiesStats({ faculties }: FacultiesStatsProps) {
  const t = useTranslations("admin");

  const stats = useMemo(() => {
    const total = faculties.length;
    const active = faculties.filter((faculty) => faculty.is_active).length;
    const inactive = faculties.filter((faculty) => !faculty.is_active).length;

    return [
      { key: "total", value: total.toLocaleString() },
      { key: "active", value: active.toLocaleString() },
      { key: "inactive", value: inactive.toLocaleString() },
    ];
  }, [faculties]);

  return (
    <StatStrip stats={stats.map((stat) => ({ ...stat, label: t(`faculties.stats.${stat.key}`) }))} />
  );
}
