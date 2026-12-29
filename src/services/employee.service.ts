import { API_BASE_URL, apiClient, extractResource } from "@/lib/api/client";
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
  /** Owner of the comment, as returned by the API (`comments.user`). */
  user?: { id: string | number; name?: string } | null;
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
  /** Extra relations to load, e.g. "documents,user". */
  include?: string;
  /** 1: only applications whose secondary school data the student typed and nobody has confirmed yet. */
  unconfirmed_secondary_record?: 1;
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

export async function forwardApplicationToDepartment(
  id: string | number,
  reason: string
): Promise<EmployeeApplication> {
  const response = await apiClient.post<EmployeeApplication | { data: EmployeeApplication }>(
    ENDPOINTS.admissionEmployee.forward(id),
    { decision_reason: reason }
  );
  return extractResource<EmployeeApplication>(response.data);
}

/** A final decision by the assigned employee; the server refuses acceptance of what only the head may decide. */
export async function acceptApplicationByEmployee(
  id: string | number,
  reason: string
): Promise<EmployeeApplication> {
  const response = await apiClient.post<EmployeeApplication | { data: EmployeeApplication }>(
    ENDPOINTS.admissionEmployee.accept(id),
    { decision_reason: reason }
  );
  return extractResource<EmployeeApplication>(response.data);
}

export async function rejectApplicationByEmployee(
  id: string | number,
  reason: string
): Promise<EmployeeApplication> {
  const response = await apiClient.post<EmployeeApplication | { data: EmployeeApplication }>(
    ENDPOINTS.admissionEmployee.reject(id),
    { decision_reason: reason }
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

export type SecondaryRecordReturnField =
  | "graduation_year"
  | "branch"
  | "gender"
  | "average"
  | "certificate_mismatch";

/** Fields of the student-typed record an employee may correct directly (none of them decides eligibility). */
export type SecondaryRecordEditPayload = Partial<{
  full_name_ar: string;
  full_name_en: string | null;
  date_of_birth: string;
  place_of_birth: string | null;
  official_address: string | null;
  student_school_id: string | null;
}>;

export type ConfirmSecondaryRecordResult = {
  returned_to_student: boolean;
  ineligible_programs: Array<{ program_id: number; name_ar: string | null; name_en: string | null; reason: string }>;
};

/** Confirms the student's typed secondary school data against the certificate attached to the application. */
export async function confirmSecondaryRecord(
  id: string | number,
  documentId?: string | number
): Promise<ConfirmSecondaryRecordResult> {
  const response = await apiClient.post(
    ENDPOINTS.admissionEmployee.confirmSecondaryRecord(id),
    documentId !== undefined ? { document_id: documentId } : undefined
  );
  const data = extractResource<Partial<ConfirmSecondaryRecordResult>>(response.data);
  return {
    returned_to_student: data?.returned_to_student === true,
    ineligible_programs: Array.isArray(data?.ineligible_programs) ? data.ineligible_programs : [],
  };
}

export async function editSecondaryRecord(
  id: string | number,
  payload: SecondaryRecordEditPayload
): Promise<void> {
  await apiClient.patch(ENDPOINTS.admissionEmployee.editSecondaryRecord(id), payload);
}

/** Sends the application back to the student: the reason names the wrong fields. */
export async function returnSecondaryRecordToStudent(
  id: string | number,
  fields: SecondaryRecordReturnField[],
  reason: string
): Promise<void> {
  await apiClient.post(ENDPOINTS.admissionEmployee.returnSecondaryRecord(id), {
    fields,
    decision_reason: reason,
  });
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
  const response = await apiClient.post<{ id: string | number; comment: string; created_at: string } | { data: { id: string | number; comment: string; created_at: string } }>(
    ENDPOINTS.admissionEmployee.comments(id),
    { comment }
  );
  // The comment is inside the data of the answer; without it the new comment has no id until the page reloads.
  return extractResource<{ id: string | number; comment: string; created_at: string }>(response.data);
}

export async function updateEmployeeComment(
  applicationId: string | number,
  commentId: string | number,
  comment: string
): Promise<{ id: string | number; comment: string; created_at: string }> {
  const response = await apiClient.put<{ id: string | number; comment: string; created_at: string } | { data: { id: string | number; comment: string; created_at: string } }>(
    ENDPOINTS.admissionEmployee.updateComment(applicationId, commentId),
    { comment }
  );
  return extractResource<{ id: string | number; comment: string; created_at: string }>(response.data);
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


/**
 * Turns the list's `download_url` into a path for apiClient, whose baseURL already holds
 * `/api/v1`. Absolute URLs are refused so the token is never sent to another host.
 */
export function toApiClientPath(downloadUrl: string, baseUrl: string = API_BASE_URL): string | null {
  if (!downloadUrl.startsWith("/") || downloadUrl.startsWith("//")) return null;
  const basePath = new URL(baseUrl, "http://localhost").pathname.replace(/\/+$/, "");
  return basePath && downloadUrl.startsWith(`${basePath}/`) ? downloadUrl.slice(basePath.length) : downloadUrl;
}

/** Asks, with the employee's token, for the temporary signed link to a document's file. */
export async function getEmployeeDocumentFileUrl(downloadUrl: string): Promise<string> {
  const path = toApiClientPath(downloadUrl);
  if (!path) throw new Error("Unsupported document link.");
  const response = await apiClient.get(path);
  const url = extractResource<{ download_url?: string }>(response.data).download_url;
  if (!url) throw new Error("The server returned no document link.");
  return url;
}


/** Asks, with the staff token, for the temporary signed link to a document by its id. */
export async function getStaffDocumentFileUrl(documentId: string | number): Promise<string> {
  return getEmployeeDocumentFileUrl(ENDPOINTS.admissionEmployee.documentFile(documentId));
}
