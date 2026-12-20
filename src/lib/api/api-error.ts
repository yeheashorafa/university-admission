import { AxiosError } from "axios";
import { getNetworkErrorMessage } from "./network-error-message";
import { getReasonCodeMessage, getServerErrorMessage, readReasonCode } from "./reason-code-messages";

export type ValidationErrors = Record<string, string[]>;

export class ApiError extends Error {
  public status?: number;
  public errors?: ValidationErrors;
  public data?: unknown;
  public reasonCode?: string;
  /** The request got no response at all: offline, DNS, CORS or timeout. */
  public isNetworkError?: boolean;

  constructor(
    message: string,
    options?: {
      status?: number;
      errors?: ValidationErrors;
      data?: unknown;
      reasonCode?: string;
      isNetworkError?: boolean;
    }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options?.status;
    this.errors = options?.errors;
    this.data = options?.data;
    this.reasonCode = options?.reasonCode;
    this.isNetworkError = options?.isNetworkError;

    // Restore prototype chain
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function extractApiError(error: unknown): ApiError {
  if (isApiError(error)) {
    return error;
  }

  if (error instanceof AxiosError) {
    const status = error.response?.status;
    const responseData = error.response?.data as
      | { message?: string; errors?: ValidationErrors }
      | undefined;

    const reasonCode = readReasonCode(responseData?.errors);

    let message =
      responseData?.message ||
      error.message ||
      "An unexpected error occurred.";

    if (status === 401) {
      message = responseData?.message || "Unauthenticated session. Please log in again.";
    } else if (status === 403) {
      const serverMsg = responseData?.message || "";
      const isVerificationMsg =
        serverMsg.toLowerCase().includes("verify") ||
        serverMsg.toLowerCase().includes("unverified") ||
        serverMsg.includes("تفعيل");

      if (isVerificationMsg) {
        const isAr =
          typeof window !== "undefined" &&
          (window.location.pathname.startsWith("/ar") ||
            document.documentElement.lang === "ar");
        message = isAr
          ? "يرجى تفعيل حسابك قبل المتابعة."
          : "Please verify your account before continuing.";
      } else {
        message = serverMsg || "You do not have permission to perform this action.";
      }
    } else if (status === 404) {
      message = responseData?.message || "Requested resource was not found.";
    } else if (status === 422) {
      message = responseData?.message || "Validation failed. Please check your inputs.";
    } else if (status === 429) {
      message =
        responseData?.message ||
        "Too many requests. Please wait a moment and try again.";
    } else if (status && status >= 500) {
      message = getServerErrorMessage();
    }

    // A known reason_code wins over the generic status-based message; an unknown
    // code keeps the original backend message computed above.
    message = getReasonCodeMessage(reasonCode) ?? message;

    // No response at all: the library's own text ("Network Error") is never shown.
    const isNetworkError = !error.response && error.code !== AxiosError.ERR_CANCELED;
    if (isNetworkError) message = getNetworkErrorMessage() || message;

    return new ApiError(message, {
      status,
      errors: responseData?.errors,
      data: error.response?.data,
      reasonCode,
      isNetworkError,
    });
  }

  if (error instanceof Error) {
    return new ApiError(error.message);
  }

  return new ApiError("An unknown network error occurred.");
}

export function isVerificationError(error: unknown): boolean {
  const apiError = extractApiError(error);
  if (apiError.status !== 403) return false;

  const rawDataMsg =
    typeof apiError.data === "object" && apiError.data !== null && "message" in apiError.data
      ? String((apiError.data as { message?: string }).message || "")
      : "";

  const combinedMsg = `${apiError.message || ""} ${rawDataMsg}`.toLowerCase();

  return (
    combinedMsg.includes("verify") ||
    combinedMsg.includes("unverified") ||
    combinedMsg.includes("verification") ||
    combinedMsg.includes("تفعيل")
  );
}

export function getApiErrorMessage(error: unknown): string {
  return extractApiError(error).message;
}

export function getApiValidationErrors(error: unknown): ValidationErrors | undefined {
  return extractApiError(error).errors;
}
