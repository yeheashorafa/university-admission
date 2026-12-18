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

/** The backend refuses a second active application in the same admission cycle. */
export function isActiveApplicationError(error: unknown): boolean {
  const apiError = extractApiError(error);
  if (apiError.status !== 422) return false;

  return serializedErrorData(apiError.errors?.admission_cycle_id ?? "").includes("active application");
}

export function isPreferencesEligibilityError(error: unknown): boolean {
  const apiError = extractApiError(error);
  // The duplicate-application error also names program_id, but eligibility did not change.
  if (apiError.status !== 422 || isActiveApplicationError(error)) return false;

  const details = [
    apiError.message,
    serializedErrorData(apiError.errors),
    serializedErrorData(apiError.data),
  ].join(" ");

  return PREFERENCE_ERROR_PATTERN.test(details);
}
