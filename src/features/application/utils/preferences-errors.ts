import { extractApiError } from "@/lib/api/api-error";

const PREFERENCE_ERROR_PATTERN =
  /preference|program|average|معدل|رغب|برنامج/i;

function serializedErrorData(error: unknown): string {
  try {
    return JSON.stringify(error);
  } catch {
    return "";
  }
}

export function isPreferencesEligibilityError(error: unknown): boolean {
  const apiError = extractApiError(error);
  if (apiError.status !== 422) return false;

  const details = [
    apiError.message,
    serializedErrorData(apiError.errors),
    serializedErrorData(apiError.data),
  ].join(" ");

  return PREFERENCE_ERROR_PATTERN.test(details);
}
