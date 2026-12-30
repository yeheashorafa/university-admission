"use client";

import { StatStrip } from "@/components/common/stat-strip";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { AuthUser } from "@/services/auth.service";

type UsersStatsProps = {
  users: AuthUser[];
};

export function UsersStats({ users }: UsersStatsProps) {
  const t = useTranslations("admin");

  const stats = useMemo(() => {
    const totalUsers = users.length;
    const activeStaff = users.filter(
      (user) => user.role !== "student"
    ).length;
    const studentAccounts = users.filter((user) => user.role === "student").length;
    const pendingAccounts = 0; // removed status check

    return [
      {
        key: "totalUsers",
        value: totalUsers.toLocaleString(),
      },
      {
        key: "activeStaff",
        value: activeStaff.toLocaleString(),
      },
      {
        key: "studentAccounts",
        value: studentAccounts.toLocaleString(),
      },
      {
        key: "pendingAccounts",
        value: pendingAccounts.toLocaleString(),
      },
    ];
  }, [users]);

  return (
    <StatStrip stats={stats.map((stat) => ({ ...stat, label: t(`users.stats.${stat.key}`) }))} />
  );
}