import { ApiError, extractApiError } from "@/lib/api/api-error";

/** The backend's limit (`max:15360` KB in StoreDocumentRequest). The messages name it in the catalogs. */
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

/** Refuses a file before it is sent, with the status the server would answer. */
export function assertUploadSize(file: File): void {
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError("The file is too large.", { status: 413 });
}

/** The message, under the `documents` namespace, of an upload refused by a limit. Null for other failures. */
export function uploadLimitKey(error: unknown): "errors.tooManyAttempts" | "errors.fileTooLarge" | null {
  const { status } = extractApiError(error);
  if (status === 413) return "errors.fileTooLarge";
  return status === 429 ? "errors.tooManyAttempts" : null;
}
