import { apiClient, extractArray, extractResource } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import {
  cleanQueryParams,
  extractPaginated,
  fetchAllPages,
  type PageParams,
  type Paginated,
} from "@/lib/api/pagination";
import type { BackendApplicationStatus } from "@/lib/adapters/status-adapter";

export type AdminApplicationStatus = BackendApplicationStatus;

export type AdminApplication = {
  id: string | number;
  applicationNo: string;
  studentName: string;
  email: string;
  program: string;
  status: BackendApplicationStatus;
  submittedAt: string;
  assignedReviewerId?: string | number;
};

export type AdminApplicationListParams = PageParams & {
  status?: string;
  search?: string;
};

export async function getAdminApplicationsPage(
  params?: AdminApplicationListParams
): Promise<Paginated<AdminApplication>> {
  const response = await apiClient.get<AdminApplication[] | { data: AdminApplication[] }>(
    ENDPOINTS.admin.applications,
    { params: cleanQueryParams(params) }
  );
  return extractPaginated<AdminApplication>(response.data);
}

/** Every page of the (optionally filtered) list, for dashboards and reports that need the full set. */
export async function getAdminApplications(
  params?: Omit<AdminApplicationListParams, keyof PageParams>
): Promise<AdminApplication[]> {
  return fetchAllPages((page, per_page) => getAdminApplicationsPage({ ...params, page, per_page }));
}

export async function getAdminApplicationById(
  applicationId: string | number
): Promise<AdminApplication> {
  const response = await apiClient.get<AdminApplication | { data: AdminApplication }>(
    ENDPOINTS.admin.applicationDetail(applicationId)
  );
  return extractResource<AdminApplication>(response.data);
}

export async function assignReviewerToApplication(
  applicationId: string | number,
  reviewerId: string | number
): Promise<AdminApplication> {
  const response = await apiClient.post<AdminApplication | { data: AdminApplication }>(
    ENDPOINTS.admin.assignReviewer(applicationId),
    { assigned_reviewer_id: reviewerId }
  );
  return extractResource<AdminApplication>(response.data);
}

export async function cancelApplicationByAdmin(
  applicationId: string | number,
  cancelReason: string
): Promise<AdminApplication> {
  const response = await apiClient.post<AdminApplication | { data: AdminApplication }>(
    ENDPOINTS.admin.cancelApplication(applicationId),
    { cancel_reason: cancelReason }
  );
  return extractResource<AdminApplication>(response.data);
}

export async function changeApplicationProgramByAdmin(
  applicationId: string | number,
  programId: string | number,
  changeReason: string
): Promise<AdminApplication> {
  const response = await apiClient.patch<AdminApplication | { data: AdminApplication }>(
    ENDPOINTS.admin.changeApplicationProgram(applicationId),
    { program_id: Number(programId), change_reason: changeReason }
  );
  return extractResource<AdminApplication>(response.data);
}

export type AdminFaculty = {
  id: string | number;
  name?: string;
  name_en?: string;
  name_ar?: string;
  is_active?: boolean;
};

export type AdminCatalogListParams = PageParams & {
  search?: string;
  status?: string;
  required?: string;
};

export async function getAdminFacultiesPage(
  params?: AdminCatalogListParams
): Promise<Paginated<AdminFaculty>> {
  const response = await apiClient.get(ENDPOINTS.admin.faculties, { params: cleanQueryParams(params) });
  return extractPaginated<AdminFaculty>(response.data);
}

/** All faculties, for dropdown options. */
export async function getAdminFaculties(): Promise<AdminFaculty[]> {
  return fetchAllPages((page, per_page) => getAdminFacultiesPage({ page, per_page }));
}

/** All programs (dropdown / lookup use). The programs table pages through `getAdminProgramsPage`. */
export async function getAdminMasterCatalogPrograms() {
  return fetchAllPages(async (page, per_page) => {
    const result = await apiClient.get(ENDPOINTS.admin.programs, { params: { page, per_page } });
    return extractPaginated<unknown>(result.data);
  });
}

export async function getAdminAdmissionCycles() {
  const response = await apiClient.get(ENDPOINTS.admin.admissionCycles, {
    params: { per_page: 100 },
  });
  return extractArray(response.data);
}

export async function getAdminDocumentTypesPage(
  params?: AdminCatalogListParams
): Promise<Paginated<Record<string, unknown>>> {
  const response = await apiClient.get(ENDPOINTS.admin.documentTypes, { params: cleanQueryParams(params) });
  return extractPaginated<Record<string, unknown>>(response.data);
}

export async function getAdminApplicationTypesPage(
  params?: AdminCatalogListParams
): Promise<Paginated<Record<string, unknown>>> {
  const response = await apiClient.get(ENDPOINTS.admin.applicationTypes, { params: cleanQueryParams(params) });
  return extractPaginated<Record<string, unknown>>(response.data);
}

// ---------- Faculties CRUD ----------

export type AdminFacultyPayload = {
  name_en: string;
  name_ar: string;
  description_en?: string;
  description_ar?: string;
  is_active?: boolean;
};

export async function createAdminFaculty(
  payload: AdminFacultyPayload
): Promise<Record<string, unknown>> {
  const response = await apiClient.post(ENDPOINTS.admin.faculties, payload);
  return extractResource<Record<string, unknown>>(response.data);
}

export async function updateAdminFaculty(
  facultyId: string | number,
  payload: Partial<AdminFacultyPayload>
): Promise<Record<string, unknown>> {
  const response = await apiClient.put(
    `${ENDPOINTS.admin.faculties}/${facultyId}`,
    payload
  );
  return extractResource<Record<string, unknown>>(response.data);
}

export async function deleteAdminFaculty(facultyId: string | number): Promise<void> {
  await apiClient.delete(`${ENDPOINTS.admin.faculties}/${facultyId}`);
}

// ---------- Admission Cycles CRUD ----------

export type AdminAdmissionCycle = {
  id: number;
  name: string;
  name_ar: string | null;
  academic_year: string;
  academic_year_ar: string | null;
  semester: "first" | "second" | "summer";
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  is_open: boolean;
  applications_count?: number;
};

export type AdminAdmissionCyclePayload = {
  name: string;
  name_ar?: string | null;
  academic_year: string;
  academic_year_ar?: string | null;
  semester: "first" | "second" | "summer";
  starts_at: string;
  ends_at: string;
  is_active?: boolean;
};

export async function createAdminAdmissionCycle(
  payload: AdminAdmissionCyclePayload
): Promise<Record<string, unknown>> {
  const response = await apiClient.post(ENDPOINTS.admin.admissionCycles, payload);
  return extractResource<Record<string, unknown>>(response.data);
}

export async function updateAdminAdmissionCycle(
  cycleId: string | number,
  payload: Partial<AdminAdmissionCyclePayload>
): Promise<Record<string, unknown>> {
  const response = await apiClient.put(
    `${ENDPOINTS.admin.admissionCycles}/${cycleId}`,
    payload
  );
  return extractResource<Record<string, unknown>>(response.data);
}

export async function deleteAdminAdmissionCycle(
  cycleId: string | number
): Promise<void> {
  await apiClient.delete(`${ENDPOINTS.admin.admissionCycles}/${cycleId}`);
}

// ---------- Document Types CRUD ----------

export type AdminDocumentTypePayload = {
  name: string;
  display_name_en: string;
  display_name_ar: string;
  description?: string;
  is_required?: boolean;
};

export async function createAdminDocumentType(
  payload: AdminDocumentTypePayload
): Promise<Record<string, unknown>> {
  const response = await apiClient.post(ENDPOINTS.admin.documentTypes, payload);
  return extractResource<Record<string, unknown>>(response.data);
}

export async function updateAdminDocumentType(
  documentTypeId: string | number,
  payload: Partial<AdminDocumentTypePayload>
): Promise<Record<string, unknown>> {
  const response = await apiClient.put(
    `${ENDPOINTS.admin.documentTypes}/${documentTypeId}`,
    payload
  );
  return extractResource<Record<string, unknown>>(response.data);
}

export async function deleteAdminDocumentType(
  documentTypeId: string | number
): Promise<void> {
  await apiClient.delete(`${ENDPOINTS.admin.documentTypes}/${documentTypeId}`);
}

// ---------- Application Types CRUD ----------

export type AdminApplicationTypePayload = {
  code: string;
  name_ar: string;
  name_en: string;
  requires_department_head_approval?: boolean;
  is_active?: boolean;
};

export async function updateAdminApplicationType(
  applicationTypeId: string | number,
  payload: Partial<AdminApplicationTypePayload>
): Promise<Record<string, unknown>> {
  const response = await apiClient.put(
    `${ENDPOINTS.admin.applicationTypes}/${applicationTypeId}`,
    payload
  );
  return extractResource<Record<string, unknown>>(response.data);
}

export async function deleteAdminApplicationType(
  applicationTypeId: string | number
): Promise<void> {
  await apiClient.delete(`${ENDPOINTS.admin.applicationTypes}/${applicationTypeId}`);
}