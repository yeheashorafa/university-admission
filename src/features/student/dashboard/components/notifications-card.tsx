"use client";

import { useLocale, useTranslations } from "next-intl";
import { Bell } from "lucide-react";
import Link from "next/link";
import { routes, withLocale } from "@/constants/routes";
import { VerificationRequired, useStudentNeedsVerification } from "@/components/common/verification-required";
import { ListSkeleton } from "@/components/common/loading/list-skeleton";
import { useMyNotificationsQuery } from "@/hooks/queries/use-notifications-queries";
import { studentTitleKey } from "@/features/notifications/data/student-notification-title";
import { getNotificationTitle } from "@/services/notifications.service";

export function NotificationsCard() {
  const messagesT = useTranslations();
  const t = useTranslations("dashboard");
  const tNotifications = useTranslations("notifications");
  const locale = useLocale();

  const { data: notifications, isPending, isError, error, refetch } = useMyNotificationsQuery();
  const dataT = useTranslations("common.dataState");
  const needsVerification = useStudentNeedsVerification(error);
  const list = notifications?.slice(0, 3) || [];
  const unreadCount = notifications?.filter((n) => !n.readAt && !n.read_at).length || 0;

  return (
    <section className="rounded-xl border border-border bg-card p-6 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]">
      <div className="mb-6 flex items-center justify-between border-b border-border pb-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-primary">
          <Bell className="size-6 text-secondary" />
          {t("notifications")}
        </h2>

        {unreadCount > 0 && (
          <span className="rounded-full bg-destructive px-2 py-0.5 text-xs font-bold text-white">
            {unreadCount}
          </span>
        )}
      </div>

      {needsVerification ? (
        <VerificationRequired />
      ) : isPending ? (
        <div role="status" aria-busy="true">
          <ListSkeleton items={3} />
        </div>
      ) : isError ? (
        <div role="alert" className="space-y-2 rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
          <p>{dataT("errorTitle")}</p>
          <button type="button" onClick={() => void refetch()} className="font-bold text-primary underline">
            {dataT("retry")}
          </button>
        </div>
      ) : list.length === 0 ? (
        <div className="p-4 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
          {messagesT("dashboard.notificationsCard.div1")}
        </div>
      ) : (
        <ul className="space-y-3">
          {list.map((notification) => {
            const titleKey = studentTitleKey(notification);
            return (
            <li
              className="cursor-pointer rounded-lg border-s-4 border-s-primary bg-muted p-4 transition hover:bg-muted/70"
              key={notification.id}
            >
              <Link href={withLocale(locale, routes.notifications)}>
                <p className="text-sm font-medium leading-6 text-foreground">
                  {titleKey ? messagesT(titleKey) : getNotificationTitle(notification, tNotifications)}
                </p>
                {!titleKey && (
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                    {notification.message}
                  </p>
                )}
              </Link>
            </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
