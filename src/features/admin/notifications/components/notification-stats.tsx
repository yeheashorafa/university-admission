"use client";

import { StatStrip } from "@/components/common/stat-strip";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { AdminNotification } from "../data/admin-notifications.data";

type NotificationStatsProps = {
  notifications: AdminNotification[];
  /** Off where the list is a received inbox, which has no recipients to count. */
  showRecipients?: boolean;
};

export function NotificationStats({ notifications, showRecipients = true }: NotificationStatsProps) {
  const t = useTranslations("admin");

  const stats = useMemo(() => {
    const unread = notifications.filter(
      (notification) =>
        notification.status === "unread" || notification.status === "scheduled"
    ).length;

    const read = notifications.filter(
      (notification) =>
        notification.status === "read" || notification.status === "sent"
    ).length;

    const total = notifications.length;

    const recipientsReached = notifications.reduce(
      (totalRows, notification) =>
        totalRows + (notification.data?.total_rows ?? 0),
      0
    );

    return [
      {
        key: "unreadCount",
        value: unread.toLocaleString(),
      },
      {
        key: "readCount",
        value: read.toLocaleString(),
      },
      {
        key: "totalCount",
        value: total.toLocaleString(),
      },
      {
        key: "recipientsReached",
        value: recipientsReached.toLocaleString(),
      },
    ];
  }, [notifications]);

  const visibleStats = showRecipients ? stats : stats.filter((stat) => stat.key !== "recipientsReached");

  return (
    <StatStrip stats={visibleStats.map((stat) => ({ ...stat, label: t(`notifications.stats.${stat.key}`) }))} />
  );
}