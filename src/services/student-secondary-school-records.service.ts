import { apiClient, extractArray, extractResource } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";

export type SecondarySchoolRecord = {
  id?: string | number;
  student_school_id?: string;
  graduation_year?: number;
  average?: number;
  /** Official date of birth (YYYY-MM-DD) from the results file. */
  date_of_birth?: string | null;
  gender?: "male" | "female" | null;
  full_name_ar?: string | null;
  full_name_en?: string | null;
  /** imported: from the official file. student_entered: typed by the student. */
  source?: "imported" | "student_entered";
  /** unconfirmed: typed by the student and not checked against the certificate by an employee yet. */
  verification_status?: "confirmed" | "unconfirmed";
  is_confirmed?: boolean;
  confirmed_at?: string | null;
  confirmed_by?: number | null;
  confirmation_document_id?: number | null;
  /** First name, first letter of the father's and the grandfather's names, family name. */
  english_name?: {
    first: string | null;
    father: string | null;
    grandfather: string | null;
    family: string | null;
  } | null;
  branch?: { id: number; name?: string; name_ar?: string | null; name_en?: string | null } | null;
  created_at?: string;
  updated_at?: string;
};

export type UpdateSecondarySchoolRecordPayload = {
  student_school_id: string;
  graduation_year: number;
  average: number;
};

export type SaveSecondarySchoolRecordPayload = {
  graduation_year: number;
  branch_id: number;
  gender: "male" | "female";
  average: number;
  student_school_id?: string;
  full_name_ar?: string;
  full_name_en?: string;
};

/** True while an employee still has to check the record against the certificate. */
export function isSecondaryRecordUnconfirmed(record: SecondarySchoolRecord | null | undefined): boolean {
  return record?.verification_status === "unconfirmed";
}

/** Only an imported, confirmed record lets the certificate be uploaded later (the backend's rule). */
export function isCertificatePledgeable(record: SecondarySchoolRecord | null | undefined): boolean {
  return record?.source === "imported" && record.verification_status === "confirmed";
}

export type SecondaryRecordOrigin = "imported" | "unconfirmed" | "confirmed";

/** Where the data on screen really comes from; "confirmed" means an employee checked what the student typed. */
export function secondaryRecordOrigin(record: SecondarySchoolRecord | null | undefined): SecondaryRecordOrigin {
  if (isSecondaryRecordUnconfirmed(record)) return "unconfirmed";
  return record?.source === "student_entered" ? "confirmed" : "imported";
}

/** Saves the student's own secondary school data (only when no record was imported). */
export async function saveMySecondarySchoolRecord(
  payload: SaveSecondarySchoolRecordPayload
): Promise<SecondarySchoolRecord> {
  const response = await apiClient.put(ENDPOINTS.student.secondaryRecord, payload);
  return extractResource<SecondarySchoolRecord>(response.data);
}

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
