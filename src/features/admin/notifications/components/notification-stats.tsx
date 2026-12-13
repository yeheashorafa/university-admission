"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { Clock3, FileText, Send, Users } from "lucide-react";
import type { AdminNotification } from "../data/admin-notifications.data";

const icons = [Send, Clock3, FileText, Users];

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
    <section className={`grid grid-cols-1 gap-4 ${showRecipients ? "sm:grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-3"}`}>
      {visibleStats.map((stat, index) => {
        const Icon = icons[index];

        return (
          <article
            key={stat.key}
            className="rounded-xl border border-border bg-card p-5 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]"
          >
            <div className="mb-5 flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-6" />
            </div>

            <p className="text-sm font-medium text-muted-foreground">
              {t(`notifications.stats.${stat.key}`)}
            </p>

            <p className="mt-1 text-3xl font-bold text-primary">
              {stat.value}
            </p>
          </article>
        );
      })}
    </section>
  );
}