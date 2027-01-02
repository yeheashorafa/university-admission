import { apiClient } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { extractResource } from "@/lib/api/response";

export type AdminDashboardCards = {
  total_submitted: number;
  submitted_today: number;
  submitted_this_week: number;
  under_review: number;
  forwarded_to_department_head: number;
  overdue: number;
  /** Days without a status change after which an application counts as overdue (server config). */
  overdue_after_days: number;
  /** In progress with no real status change for more than `stalled_after_days` (the shared definition). Absent from an older server. */
  stalled?: number;
  stalled_after_days?: number;
  /** Percentage 0–100 of the decided applications, as in the dean reports; null when nothing has been decided yet. */
  acceptance_rate: number | null;
  /** The counts behind the rate. Absent until the server that sends them is deployed. */
  acceptance_rate_numerator?: number | null;
  acceptance_rate_denominator?: number | null;
  /** Acceptances cancelled after they were issued. */
  cancelled_acceptances?: number;
  documents_awaiting_verification: number;
  students_registered: number;
};

export type AdminDashboardStatusCount = { status: string; count: number };

export type AdminDashboardFacultyCount = {
  faculty_id: number;
  name_ar: string | null;
  name_en: string | null;
  count: number;
};

export type AdminDashboardDayCount = { date: string; count: number };

export type AdminDashboardActivity = {
  application_id: number;
  application_number: string | null;
  old_status: string;
  new_status: string;
  changed_at: string | null;
  actor_role: string | null;
};

export type AdminDashboardData = {
  cards: AdminDashboardCards;
  charts: {
    by_status: AdminDashboardStatusCount[];
    by_faculty: AdminDashboardFacultyCount[];
    submissions_last_30_days: AdminDashboardDayCount[];
  };
  recent_activity: AdminDashboardActivity[];
};

export async function getAdminDashboard(): Promise<AdminDashboardData> {
  const response = await apiClient.get(ENDPOINTS.admin.dashboard);
  return extractResource<AdminDashboardData>(response.data);
}
