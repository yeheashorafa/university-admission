import { apiClient, extractArray, extractResource } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";

export type SecondarySchoolRecord = {
  id?: string | number;
  student_school_id?: string;
  graduation_year?: number;
  average?: number;
  branch?: { id: number; name?: string; name_ar?: string | null; name_en?: string | null } | null;
  created_at?: string;
  updated_at?: string;
};

export type UpdateSecondarySchoolRecordPayload = {
  student_school_id: string;
  graduation_year: number;
  average: number;
};

export async function getMySecondarySchoolRecord(): Promise<SecondarySchoolRecord | null> {
  const response = await apiClient.get(ENDPOINTS.student.secondarySchoolRecords);
  return mySecondarySchoolRecordFrom(response.data);
}

/** The list arrives wrapped twice: { data: { data: [record] } }. */
export function mySecondarySchoolRecordFrom(responseData: unknown): SecondarySchoolRecord | null {
  return extractArray<SecondarySchoolRecord>(responseData)[0] ?? null;
}

export async function updateMySecondarySchoolRecord(
  id: string | number,
  payload: UpdateSecondarySchoolRecordPayload
): Promise<SecondarySchoolRecord> {
  const response = await apiClient.put(
    ENDPOINTS.student.secondarySchoolRecordsUpdate(id),
    payload
  );
  return extractResource<SecondarySchoolRecord>(response.data);
}
