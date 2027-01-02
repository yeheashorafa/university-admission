import { apiClient, extractResource } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";

export type DeanStatistics = {
  total_users?: number;
  total_students?: number;
  /** Superseded by `counted_applications` (drafts included); removed in F2b. */
  total_applications?: number;
  /** Applications, drafts not counted (api.md 3.6.12). */
  counted_applications?: number;
  total_documents?: number;
  total_programs?: number;
  total_faculties?: number;
  total_admission_cycles?: number;
  pending_applications?: number;
  under_review_applications?: number;
  returned_for_revision_applications?: number;
  accepted_applications?: number;
  rejected_applications?: number;
  reviewer_workload?: {
    user_id: number;
    name: string;
    role: string;
    open_applications: number;
  }[];
  /**
   * Every application in progress, aged on the stalled clock, in bands relative to the stalled threshold.
   * `over_threshold` equals the stalled report's `stalled_total`.
   */
  open_application_age?: {
    under_3_days: number;
    from_3_days_to_threshold: number;
    over_threshold: number;
    unknown: number;
    threshold_days: number;
  };
  /** Superseded by `open_application_age` (two statuses, a literal 7 days); removed in F2b. */
  pending_review_age?: {
    under_3_days: number;
    from_3_to_7_days: number;
    over_7_days: number;
    unknown: number;
  };
  rejected_documents_by_type?: {
    document_type_id: number;
    name: string;
    label: string | null;
    label_ar: string | null;
    count: number;
  }[];
  ai_flagged_applications?: {
    flagged: number;
    pending_manual_review: number;
    total: number;
  };
};

export type DeanDashboardStats = {
  statistics: DeanStatistics;
};

export async function getDeanDashboardStats(): Promise<DeanDashboardStats> {
  const response = await apiClient.get<DeanDashboardStats>(
    ENDPOINTS.admissionDean.dashboard
  );
  return extractResource<DeanDashboardStats>(response.data);
}
