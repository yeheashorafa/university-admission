"use client";

import { useMemo } from "react";
import Swal from "sweetalert2";
import { CheckCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  useEmployeeNotificationsQuery,
  useMarkEmployeeNotificationAsReadMutation,
  useMarkAllEmployeeNotificationsAsReadMutation,
  useDeleteEmployeeNotificationMutation,
} from "@/hooks/queries/use-employee-notifications-queries";
import { getApiErrorMessage } from "@/lib/api/api-error";
import { formatDateTime } from "@/lib/utils/application-formatters";
import { getNotificationTitle, type NotificationItem } from "@/services/notifications.service";
import type { NotificationDataSummary } from "@/services/employee-notifications.service";
import { AdminNotificationsHeader } from "@/features/admin/notifications/components/admin-notifications-header";
import { NotificationStats } from "@/features/admin/notifications/components/notification-stats";
import { NotificationsList } from "@/features/admin/notifications/components/notifications-list";
import type { AdminNotification, NotificationType } from "@/features/admin/notifications/data/admin-notifications.data";

// Every staff notification has type "staff", so the status transition in its data names which one it
// is. This is the one an admission employee receives; anything else keeps the server's message.
const STAFF_MESSAGE_KEYS: Record<string, string> = {
  "staff:submitted:under_review": "assigned",
};

export function EmployeeNotificationsPage() {
  const t = useTranslations("admin");
  const tNotifications = useTranslations("notifications");
  const locale = useLocale();

  const query = useEmployeeNotificationsQuery();

  const markRead = useMarkEmployeeNotificationAsReadMutation();
  const markAllRead = useMarkAllEmployeeNotificationsAsReadMutation();
  const deleteNotif = useDeleteEmployeeNotificationMutation();

  const isLoading = query.isLoading;

  const notifications = useMemo<AdminNotification[]>(() => {
    const list = Array.isArray(query.data) ? query.data : [];
    return list.map((n) => {
      const staffKey = STAFF_MESSAGE_KEYS[`${n.type}:${n.data?.old_status}:${n.data?.new_status}`];
      return {
        id: String(n.id),
        title: getNotificationTitle(n as NotificationItem, tNotifications),
        message: staffKey ? t(`notifications.staffMessages.${staffKey}`) : n.message || "",
        type: (n.type as NotificationType) || "general",
        audience: t("states.notifications.systemNotifications"),
        status: n.readAt || n.read_at ? "read" : "unread",
        sentAt: n.createdAt || n.created_at
          ? formatDateTime(n.createdAt || n.created_at, locale)
          : t("states.common.today"),
        data: ((n as Record<string, unknown>).data as NotificationDataSummary) || null,
        readAt: n.readAt || n.read_at || null,
      };
    });
  }, [query.data, t, tNotifications, locale]);

  async function handleChangeStatus(notificationId: string) {
    try {
      await markRead.mutateAsync(notificationId);
      await Swal.fire({
        title: t("notifications.successTitle"),
        text: t("states.notifications.statusUpdated"),
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      await Swal.fire({
        title: t("states.common.errorTitle"),
        text: getApiErrorMessage(err),
        icon: "error",
      });
    }
  }

  async function handleMarkAllAsRead() {
    try {
      await markAllRead.mutateAsync();
      await Swal.fire({
        title: t("notifications.successTitle"),
        text: t("states.notifications.statusUpdated"),
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      await Swal.fire({
        title: t("states.common.errorTitle"),
        text: getApiErrorMessage(err),
        icon: "error",
      });
    }
  }

  async function handleDeleteNotification(notificationId: string) {
    const result = await Swal.fire({
      title: t("notifications.deleteConfirmTitle"),
      text: t("notifications.deleteConfirmDescription"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("notifications.delete"),
      cancelButtonText: t("notifications.cancel"),
    });

    if (!result.isConfirmed) return;

    try {
      await deleteNotif.mutateAsync(notificationId);
      await Swal.fire({
        title: t("notifications.successTitle"),
        text: t("notifications.deletedSuccessfully"),
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      await Swal.fire({
        title: t("states.common.errorTitle"),
        text: getApiErrorMessage(err),
        icon: "error",
      });
    }
  }

  return (
    <>
      <div className="flex flex-col gap-8">
        <AdminNotificationsHeader />

        <NotificationStats notifications={notifications} showRecipients={false} />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section className="flex flex-col gap-3 xl:col-span-12">
            <button
              type="button"
              data-testid="mark-all-read"
              onClick={handleMarkAllAsRead}
              disabled={markAllRead.isPending || !notifications.some((n) => n.status === "unread")}
              className="flex h-10 items-center gap-2 self-end rounded-[14px] bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
            >
              <CheckCheck className="size-4" />
              {t("notifications.markAllRead")}
            </button>
            {isLoading ? (
              <div className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground font-semibold">
                {t("states.notifications.loading")}
              </div>
            ) : (
              <NotificationsList
                notifications={notifications}
                onChangeStatus={handleChangeStatus}
                onDeleteNotification={handleDeleteNotification}
              />
            )}
          </section>
        </div>
      </div>
    </>
  );
}
