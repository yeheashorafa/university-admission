"use client";

import { useTranslations } from "next-intl";
import { Bell, FileWarning, GraduationCap, MailOpen } from "lucide-react";
import { useMyNotificationsQuery } from "@/hooks/queries/use-notifications-queries";

export function NotificationsStats() {
  const messagesT = useTranslations();

  const { data: notifications } = useMyNotificationsQuery();

  const total = notifications?.length ?? 0;
  const unread = notifications?.filter((n) => !n.read_at && !n.readAt).length ?? 0;
  const documentCount = notifications?.filter((n) => n.type === "document").length ?? 0;
  const statusCount = notifications?.filter((n) => n.type === "admission" || n.type === "application_status").length ?? 0;

  const stats = [
    { key: "total", label: messagesT("admin.notifications.stats.totalCount"), value: total, icon: Bell },
    { key: "unread", label: messagesT("notifications.notificationsStats.text1"), value: unread, icon: MailOpen },
    { key: "documents", label: messagesT("notifications.notificationsStats.text2"), value: documentCount, icon: FileWarning },
    { key: "status", label: messagesT("notifications.statusUpdates"), value: statusCount, icon: GraduationCap },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <article
            key={stat.key}
            className="rounded-xl border border-border bg-card p-5 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]"
          >
            <div className="mb-5 flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-6" />
            </div>

            <p className="text-sm font-medium text-muted-foreground">
              {stat.label}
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