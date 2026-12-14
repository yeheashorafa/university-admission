import type { NotificationItem } from "@/services/notifications.service";

/**
 * The backend sends student notifications as a fixed English sentence in `message`,
 * so the text shown is chosen from the type and the new status. Keys live under
 * `notifications.studentTitles`.
 */
export const STUDENT_TITLE_KEYS: Record<string, string> = {
  "application_status:draft": "draft",
  "application_status:submitted": "submitted",
  "application_status:under_review": "under_review",
  "application_status:forwarded_to_department_head": "forwarded_to_department_head",
  "application_status:returned_for_revision": "returned_for_revision",
  "application_status:accepted": "accepted",
  "application_status:rejected": "rejected",
  "application_status:cancelled": "cancelled",
};

/** The message key for a notification, or undefined to show its original text. */
export function studentTitleKey(item: NotificationItem): string | undefined {
  const key = STUDENT_TITLE_KEYS[`${item.type}:${item.data?.new_status}`];
  return key ? `notifications.studentTitles.${key}` : undefined;
}
