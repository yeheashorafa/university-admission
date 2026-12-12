import { apiClient, extractResource } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";

export type DeanStatistics = {
  total_users?: number;
  total_students?: number;
  total_applications?: number;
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
