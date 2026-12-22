import { apiClient } from "@/lib/api/client";
import { extractArray } from "@/lib/api/response";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { HeadNotificationItem as DeanNotificationItem } from "@/services/head-notifications.service";

export type { DeanNotificationItem };

export async function getDeanNotifications(): Promise<DeanNotificationItem[]> {
  const response = await apiClient.get(ENDPOINTS.admissionDean.notifications);
  return extractArray<DeanNotificationItem>(response.data);
}

export async function markDeanNotificationAsRead(id: string | number): Promise<void> {
  await apiClient.patch(ENDPOINTS.admissionDean.readNotification(id));
}

export async function markAllDeanNotificationsAsRead(): Promise<void> {
  await apiClient.patch(ENDPOINTS.admissionDean.readAllNotifications);
}

export async function deleteDeanNotification(id: string | number): Promise<void> {
  await apiClient.delete(ENDPOINTS.admissionDean.deleteNotification(id));
}
