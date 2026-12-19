import { extractApiError } from "@/lib/api/api-error";

export type ValidationFailure = {
  /** The backend name of the rejected field, e.g. "guardian_phone". */
  field: string;
  /** Why it was rejected, in the language of the request. */
  reason: string;
};

/**
 * The first field the backend rejected with its reason, for a 422 answer that lists
 * field errors. Null for any other error, so callers keep their generic message.
 */
export function firstValidationFailure(error: unknown): ValidationFailure | null {
  const apiError = extractApiError(error);
  if (apiError.status !== 422 || !apiError.errors) return null;

  for (const [field, reasons] of Object.entries(apiError.errors)) {
    const reason = Array.isArray(reasons) ? reasons.find((entry) => typeof entry === "string" && entry.trim() !== "") : undefined;
    if (reason) return { field, reason };
  }
  return null;
}

type Translator = {
  (key: string, values?: Record<string, string | number>): string;
  has(key: string): boolean;
};

/** "The field «Guardian phone» was rejected: <reason>", with the field named in the page language. */
export function rejectedFieldMessage(failure: ValidationFailure, translate: Translator): string {
  const labelKey = `application.wizard.fields.${failure.field}`;
  return translate("application.wizard.fieldRejected", {
    field: translate.has(labelKey) ? translate(labelKey) : failure.field,
    reason: failure.reason,
  });
}
