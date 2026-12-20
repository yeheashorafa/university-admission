import { extractApiError } from "@/lib/api/api-error";

/** The message, under the `documents` namespace, of an upload refused by a limit. Null for other failures. */
export function uploadLimitKey(error: unknown): "errors.tooManyAttempts" | null {
  return extractApiError(error).status === 429 ? "errors.tooManyAttempts" : null;
}
