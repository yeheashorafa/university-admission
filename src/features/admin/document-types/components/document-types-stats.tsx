"use client";

import { StatStrip } from "@/components/common/stat-strip";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { DocumentType } from "../data/document-types.data";

type DocumentTypesStatsProps = {
  documentTypes: DocumentType[];
};

export function DocumentTypesStats({
  documentTypes,
}: DocumentTypesStatsProps) {
  const t = useTranslations("admin");

  const stats = useMemo(() => {
    const total = documentTypes.length;
    const required = documentTypes.filter((item) => item.is_required).length;
    const optional = documentTypes.filter((item) => !item.is_required).length;

    return [
      { key: "total", value: total.toLocaleString() },
      { key: "required", value: required.toLocaleString() }, // stats.required
      { key: "optional", value: optional.toLocaleString() }, // stats.optional
    ];
  }, [documentTypes]);

  return (
    <StatStrip stats={stats.map((stat) => ({ ...stat, label: t(`documentTypes.stats.${stat.key}`) }))} />
  );
}
