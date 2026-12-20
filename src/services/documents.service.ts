import { ApiError } from "@/lib/api/api-error";
import { assertUploadSize } from "@/lib/upload-limits";
import { apiClient, extractArray, extractResource } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";

export type AiCheckStatus = "pending" | "verified" | "failed";

export type StudentDocument = {
  id: string | number;
  document_type_id?: string | number;
  document_type?: { id?: string | number; name?: string; display_name_ar?: string; display_name_en?: string };
  status?: string;
  documentTypeName?: string;
  type?: string;
  title?: string;
  notes?: string;
  fileUrl?: string;
  ai_check_status?: AiCheckStatus;
  aiCheckNotes?: string;
  rejectionReason?: string;
  uploadedAt?: string;
  createdAt?: string;
};

export type UploadDocumentParams = {
  file: File;
  document_type_id: string | number;
  notes?: string;
};

export const ALLOWED_DOCUMENT_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
];

export function isAllowedFileType(file: File): boolean {
  if (!file) return false;
  if (ALLOWED_DOCUMENT_FILE_TYPES.includes(file.type.toLowerCase())) {
    return true;
  }
  const ext = file.name.split(".").pop()?.toLowerCase();
  return ext === "pdf" || ext === "jpg" || ext === "jpeg" || ext === "png";
}

export async function getMyDocuments(): Promise<StudentDocument[]> {
  const response = await apiClient.get(ENDPOINTS.student.documents);
  return extractArray<StudentDocument>(response.data);
}

export async function getDocumentById(id: string | number): Promise<StudentDocument> {
  const response = await apiClient.get(ENDPOINTS.student.documentDetail(id));
  return extractResource<StudentDocument>(response.data);
}

/** A short-lived signed link to the stored file. */
export async function getDocumentDownloadUrl(id: string | number): Promise<string | null> {
  const response = await apiClient.get(ENDPOINTS.student.documentDetail(id));
  return extractResource<{ download_url?: string }>(response.data).download_url ?? null;
}

export async function uploadDocument(
  paramOrType: UploadDocumentParams | string | number,
  maybeFile?: File,
  maybeNotes?: string
): Promise<StudentDocument> {
  const formData = new FormData();

  if (typeof paramOrType === "object" && paramOrType !== null && "file" in paramOrType) {
    if (!isAllowedFileType(paramOrType.file)) {
      throw new ApiError("The file type is not allowed.", { status: 422 });
    }
    assertUploadSize(paramOrType.file);
    formData.append("file", paramOrType.file);
    formData.append("document_type_id", String(paramOrType.document_type_id));
    formData.append("notes", paramOrType.notes || "");
  } else {
    if (maybeFile && !isAllowedFileType(maybeFile)) {
      throw new ApiError("The file type is not allowed.", { status: 422 });
    }
    if (maybeFile) assertUploadSize(maybeFile);
    formData.append("document_type_id", String(paramOrType));
    if (maybeFile) {
      formData.append("file", maybeFile);
    }
    formData.append("notes", maybeNotes || "");
  }

  const response = await apiClient.post(
    ENDPOINTS.student.documents,
    formData
  );
  return extractResource<StudentDocument>(response.data);
}

export async function deleteDocument(documentId: string | number): Promise<void> {
  await apiClient.delete(ENDPOINTS.student.deleteDocument(documentId));
}

export async function attachDocumentToApplication(
  applicationId: string | number,
  documentId: string | number
): Promise<{ success: boolean; message?: string }> {
  const response = await apiClient.post<{ success: boolean; message?: string }>(
    ENDPOINTS.student.attachDocument(applicationId, documentId)
  );
  return response.data;
}