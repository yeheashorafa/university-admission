import { apiClient, extractResource } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import {
  cleanQueryParams,
  extractPaginated,
  fetchAllPages,
  type PageParams,
  type Paginated,
} from "@/lib/api/pagination";
import type { BackendApplicationStatus } from "@/lib/adapters/status-adapter";

export type EmployeeComment = {
  id: string | number;
  comment: string;
  author?: string;
  /** Owner of the comment, as returned by the API (`comments.user`). */
  user?: { id: string | number } | null;
  created_at?: string;
};

export type EmployeeApplication = {
  id: string | number;
  applicationNo: string;
  studentName: string;
  studentEmail: string;
  nationalId?: string;
  program: string;
  status: BackendApplicationStatus;
  submittedAt: string;
  aiVerificationStatus?: "pending" | "verified" | "failed";
  commentsCount?: number;
  comments?: EmployeeComment[];
};

export type EmployeeApplicationListParams = PageParams & {
  status?: string;
  search?: string;
};

export async function getEmployeeApplicationsPage(
  params?: EmployeeApplicationListParams
): Promise<Paginated<EmployeeApplication>> {
  const response = await apiClient.get<EmployeeApplication[] | { data: EmployeeApplication[] }>(
    ENDPOINTS.admissionEmployee.applications,
    { params: cleanQueryParams(params) }
  );
  return extractPaginated<EmployeeApplication>(response.data);
}

/** Every page of the (optionally filtered) list, for dashboards and queues that need the full set. */
export async function getEmployeeApplications(
  params?: Omit<EmployeeApplicationListParams, keyof PageParams>
): Promise<EmployeeApplication[]> {
  return fetchAllPages((page, per_page) => getEmployeeApplicationsPage({ ...params, page, per_page }));
}

export async function getEmployeeApplicationById(
  id: string | number
): Promise<EmployeeApplication> {
  const response = await apiClient.get<EmployeeApplication | { data: EmployeeApplication }>(
    ENDPOINTS.admissionEmployee.applicationDetail(id)
  );
  return extractResource<EmployeeApplication>(response.data);
}

export async function acceptEmployeeApplication(
  id: string | number,
  reason: string
): Promise<EmployeeApplication> {
  const response = await apiClient.post<EmployeeApplication | { data: EmployeeApplication }>(
    ENDPOINTS.admissionEmployee.accept(id),
    { decision_reason: reason }
  );
  return extractResource<EmployeeApplication>(response.data);
}

export async function forwardApplicationToDepartment(
  id: string | number
): Promise<EmployeeApplication> {
  const response = await apiClient.post<EmployeeApplication | { data: EmployeeApplication }>(
    ENDPOINTS.admissionEmployee.forward(id)
  );
  return extractResource<EmployeeApplication>(response.data);
}

export async function requestApplicationRevision(
  id: string | number,
  reason: string
): Promise<EmployeeApplication> {
  const response = await apiClient.post<EmployeeApplication | { data: EmployeeApplication }>(
    ENDPOINTS.admissionEmployee.requestRevision(id),
    { decision_reason: reason }
  );
  return extractResource<EmployeeApplication>(response.data);
}

export async function verifyAiCheck(
  id: string | number,
  notes?: string
): Promise<EmployeeApplication> {
  const response = await apiClient.post<EmployeeApplication | { data: EmployeeApplication }>(
    ENDPOINTS.admissionEmployee.verifyAi(id),
    notes ? { decision_reason: notes } : undefined
  );
  return extractResource<EmployeeApplication>(response.data);
}

export async function addEmployeeComment(
  id: string | number,
  comment: string
): Promise<{ id: string | number; comment: string; created_at: string }> {
  const response = await apiClient.post<{ id: string | number; comment: string; created_at: string }>(
    ENDPOINTS.admissionEmployee.comments(id),
    { comment }
  );
  return response.data;
}

export async function updateEmployeeComment(
  applicationId: string | number,
  commentId: string | number,
  comment: string
): Promise<{ id: string | number; comment: string; created_at: string }> {
  const response = await apiClient.put<{ id: string | number; comment: string; created_at: string }>(
    ENDPOINTS.admissionEmployee.updateComment(applicationId, commentId),
    { comment }
  );
  return response.data;
}

export async function deleteEmployeeComment(
  applicationId: string | number,
  commentId: string | number
): Promise<void> {
  await apiClient.delete(
    ENDPOINTS.admissionEmployee.deleteComment(applicationId, commentId)
  );
}

export async function verifyDocumentByEmployee(
  documentId: string | number,
  status: "verified" | "rejected",
  reviewNotes?: string
): Promise<unknown> {
  const response = await apiClient.post(
    ENDPOINTS.admissionEmployee.verifyDocument(documentId),
    { status, review_notes: reviewNotes }
  );
  return response.data;
}

