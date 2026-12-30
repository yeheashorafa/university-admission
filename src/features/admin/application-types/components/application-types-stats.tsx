"use client";

import { StatStrip } from "@/components/common/stat-strip";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { ApplicationType } from "../data/application-types.data";

type ApplicationTypesStatsProps = {
  applicationTypes: ApplicationType[];
};

export function ApplicationTypesStats({
  applicationTypes,
}: ApplicationTypesStatsProps) {
  const t = useTranslations("admin");

  const stats = useMemo(() => {
    const total = applicationTypes.length;
    const active = applicationTypes.filter(
      (item) => item.is_active
    ).length;
    const inactive = applicationTypes.filter(
      (item) => !item.is_active
    ).length;

    return [
      { key: "total", value: total.toLocaleString() },
      { key: "active", value: active.toLocaleString() },
      { key: "inactive", value: inactive.toLocaleString() },
    ];
  }, [applicationTypes]);

  return (
    <StatStrip stats={stats.map((stat) => ({ ...stat, label: t(`applicationTypes.stats.${stat.key}`) }))} />
  );
}
