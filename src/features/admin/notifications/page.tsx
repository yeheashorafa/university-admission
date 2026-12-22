"use client";

import { useMemo } from "react";
import Swal from "sweetalert2";
import { useTranslations } from "next-intl";
import { DataState } from "@/components/common/data-state";
import { ListSkeleton } from "@/components/common/loading/list-skeleton";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import {
  useAdminNotificationsQuery,
  useMarkAdminNotificationAsReadMutation,
  useDeleteAdminNotificationMutation,
} from "@/hooks/queries/use-admin-notifications-queries";
import {
  useStaffNotificationsQuery,
  useMarkStaffNotificationAsReadMutation,
  useDeleteStaffNotificationMutation,
} from "@/hooks/queries/use-notifications-queries";
import { getApiErrorMessage } from "@/lib/api/api-error";
import { getNotificationTitle } from "@/services/notifications.service";
import type { NotificationDataSummary } from "@/services/admin-notifications.service";
import { AdminNotificationsHeader } from "./components/admin-notifications-header";
import { NotificationStats } from "./components/notification-stats";

import { NotificationsList } from "./components/notifications-list";
import type { AdminNotification, NotificationType } from "./data/admin-notifications.data";

export function AdminNotificationsPage() {
  const t = useTranslations("admin");
  const tNotifications = useTranslations("notifications");
  const { role } = useCurrentAuth();

  const isAdmin = role === "admin";
  const isStaff = role === "admission_employee" || role === "department_head";

  const adminQuery = useAdminNotificationsQuery({ enabled: isAdmin });
  const staffQuery = useStaffNotificationsQuery();

  const markAdminRead = useMarkAdminNotificationAsReadMutation();
  const markStaffRead = useMarkStaffNotificationAsReadMutation();

  const deleteAdminNotif = useDeleteAdminNotificationMutation();
  const deleteStaffNotif = useDeleteStaffNotificationMutation();

  // isPending (not isLoading) so the skeleton also covers the moment before the query is enabled.
  const activeQuery = isAdmin ? adminQuery : isStaff ? staffQuery : null;
  const isLoading = activeQuery?.isPending ?? false;
  const isError = activeQuery?.isError ?? false;

  const notifications = useMemo<AdminNotification[]>(() => {
    if (isAdmin) {
      const list = Array.isArray(adminQuery.data) ? adminQuery.data : [];
      return list.map((n) => ({
        id: String(n.id),
        title: n.title || (n.type === "secondary_school_record_import" ? t("tawjihiImportTitle") : t("states.notifications.adminNotificationFallback")),
        message: n.message || "",
        type: (n.type as NotificationType) || "general",
        audience: t("states.notifications.adminSystem"),
        status: n.read_at || n.readAt ? "read" : "unread",
        sentAt: n.created_at || n.createdAt || t("states.common.today"),
        data: n.data || null,
        readAt: n.read_at || n.readAt || null,
      }));
    } else if (isStaff) {
      const list = Array.isArray(staffQuery.data) ? staffQuery.data : [];
      return list.map((n) => ({
        id: String(n.id),
        title: getNotificationTitle(n, tNotifications),
        message: n.message,
        type: (n.type as NotificationType) || "general",
        audience: t("states.notifications.systemNotifications"),
        status: n.readAt || n.read_at ? "read" : "unread",
        sentAt: n.createdAt || n.created_at || t("states.common.today"),
        data: ((n as Record<string, unknown>).data as NotificationDataSummary) || null,
      }));
    }
    return [];
  }, [isAdmin, isStaff, adminQuery.data, staffQuery.data, t, tNotifications]);

  async function handleChangeStatus(notificationId: string) {
    try {
      if (isAdmin) {
        await markAdminRead.mutateAsync(notificationId);
      } else if (isStaff) {
        await markStaffRead.mutateAsync(notificationId);
      }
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
      if (isAdmin) {
        await deleteAdminNotif.mutateAsync(notificationId);
      } else if (isStaff) {
        await deleteStaffNotif.mutateAsync(notificationId);
      }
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

        <NotificationStats notifications={notifications} />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section className="xl:col-span-12">
            <DataState
              isLoading={isLoading}
              isError={isError}
              data={notifications}
              onRetry={() => void activeQuery?.refetch()}
              emptyTitle={t("notifications.noNotificationsFound")}
              loadingFallback={<ListSkeleton items={4} />}
            >
              <NotificationsList
                notifications={notifications}
                onChangeStatus={handleChangeStatus}
                onDeleteNotification={handleDeleteNotification}
              />
            </DataState>
          </section>
        </div>
      </div>
    </>
  );
}