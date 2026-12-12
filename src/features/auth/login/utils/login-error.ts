import { extractApiError } from "@/lib/api/api-error";

export type LoginFieldErrors = { email?: string; password?: string };

/** Translation keys only: the server's message text is never returned to the UI. */
export function getLoginError(
  error: unknown,
  values: { email: string; password: string }
): { messageKey: string; fields: LoginFieldErrors } {
  const { status, errors, data, isNetworkError } = extractApiError(error);
  const result = (messageKey: string, fields: LoginFieldErrors = {}) => ({ messageKey, fields });

  if (status === 401) return result("common.invalidCredentials");

  if (status === 403) {
    // The server text only picks which translation to show.
    const serverMessage = String((data as { message?: unknown } | undefined)?.message ?? "");
    return result(
      /inactive|disabled|deactivated/i.test(serverMessage)
        ? "auth.loginErrors.accountInactive"
        : "auth.loginErrors.forbidden"
    );
  }

  if (status === 422) {
    const fields: LoginFieldErrors = {};
    if (errors?.email) {
      fields.email = values.email.trim() ? "auth.invalidEmailFormat" : "auth.emailRequired";
    }
    if (errors?.password) {
      fields.password = values.password
        ? "auth.loginErrors.invalidPassword"
        : "auth.passwordRequired";
    }
    return Object.keys(fields).length > 0
      ? result("auth.checkHighlightedFields", fields)
      : result("auth.loginErrors.unexpected");
  }

  if (status === 429) return result("auth.loginErrors.tooManyAttempts");
  if (status !== undefined && status >= 500) return result("auth.loginErrors.server");
  if (isNetworkError) return result("auth.loginErrors.network");

  return result("auth.loginErrors.unexpected");
}
