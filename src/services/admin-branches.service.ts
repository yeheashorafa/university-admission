import { apiClient, extractResource } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import {
  cleanQueryParams,
  extractPaginated,
  fetchAllPages,
  type PageParams,
  type Paginated,
} from "@/lib/api/pagination";

export type AdminBranch = {
  id: string | number;
  name?: string;
  name_en?: string;
  name_ar?: string;
  code?: string | null;
  is_active?: boolean;
};

export type AdminBranchPayload = {
  name_en: string;
  name_ar: string;
  /** Optional; send null (not an empty string) when left blank. */
  code?: string | null;
  is_active?: boolean;
};

export type AdminBranchListParams = PageParams & {
  search?: string;
  status?: string;
};

export async function getAdminBranchesPage(
  params?: AdminBranchListParams
): Promise<Paginated<AdminBranch>> {
  const response = await apiClient.get<AdminBranch[] | { data: AdminBranch[] }>(
    ENDPOINTS.admin.branches.index,
    { params: cleanQueryParams(params) }
  );
  return extractPaginated<AdminBranch>(response.data);
}

/** All branches, for dropdown options and filter bars. */
export async function getAdminBranches(): Promise<AdminBranch[]> {
  return fetchAllPages((page, per_page) => getAdminBranchesPage({ page, per_page }));
}

export async function createAdminBranch(payload: AdminBranchPayload): Promise<AdminBranch> {
  const response = await apiClient.post<AdminBranch | { data: AdminBranch }>(
    ENDPOINTS.admin.branches.store,
    payload
  );
  return extractResource<AdminBranch>(response.data);
}

export async function updateAdminBranch(
  branchId: string | number,
  payload: Partial<AdminBranchPayload>
): Promise<AdminBranch> {
  const response = await apiClient.put<AdminBranch | { data: AdminBranch }>(
    ENDPOINTS.admin.branches.update(branchId),
    payload
  );
  return extractResource<AdminBranch>(response.data);
}

export async function deleteAdminBranch(branchId: string | number): Promise<void> {
  await apiClient.delete(ENDPOINTS.admin.branches.destroy(branchId));
}
