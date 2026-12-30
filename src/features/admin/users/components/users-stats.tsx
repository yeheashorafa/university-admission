"use client";

import { StatStrip } from "@/components/common/stat-strip";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { AuthUser } from "@/services/auth.service";

type UsersStatsProps = {
  users: AuthUser[];
  /** The server total; the other figures count the page shown. */
  total: number;
};

export function UsersStats({ users, total }: UsersStatsProps) {
  const t = useTranslations("admin");

  const stats = useMemo(() => {
    const activeStaff = users.filter(
      (user) => user.role !== "student"
    ).length;
    const studentAccounts = users.filter((user) => user.role === "student").length;

    return [
      {
        key: "totalUsers",
        value: total.toLocaleString(),
      },
      {
        key: "activeStaff",
        value: activeStaff.toLocaleString(),
      },
      {
        key: "studentAccounts",
        value: studentAccounts.toLocaleString(),
      },
    ];
  }, [users, total]);

  return (
    <StatStrip
      stats={stats.map((stat) => ({
        ...stat,
        label: t(`users.stats.${stat.key}`),
        note: stat.key === "totalUsers" ? undefined : t("applications.pageScopedBadge"),
      }))}
    />
  );
}