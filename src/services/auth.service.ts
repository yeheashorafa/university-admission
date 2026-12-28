import { apiClient, refreshAuthToken } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { UserRole } from "@/constants/roles";
import { isAccountVerificationBypassed } from "@/lib/auth-verification";

export type { UserRole };
import { normalizeRole } from "@/constants/roles";

export type AuthUser = {
  id: string | number;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  avatar?: string;
  national_id?: string;
  is_verified?: boolean;
  verified?: boolean;
  email_verified_at?: string | null;
  verification_method?: string | null;
  /** The language the user saved; null until one is saved. */
  locale?: "ar" | "en" | null;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type IdentifierType = "national_id" | "passport";

/**
 * The account is created from one identifier that matches an imported secondary
 * school record; the name is sent only when the identifier has no such record (otherwise the backend
 * takes it from the record).
 */
export type RegisterPayload = {
  /** First question: does the student hold a Palestinian ID? Decides the identifier. */
  has_palestinian_id: boolean;
  /** Second question: where the student lives now. Extra information only. */
  current_residence: "inside_gaza" | "outside_gaza";
  identifier_type: IdentifierType;
  national_id?: string;
  passport_number?: string;
  /** Arabic full name, sent only when no imported record exists for the identifier. */
  name?: string;
  /** English full name (optional); stored as first name, initials and family name. */
  name_en?: string;
  email: string;
  phone: string;
};

/** A masked name from the matching secondary school record: the full name is only known after registration. */
export async function lookupSecondaryRecord(
  identifierType: IdentifierType,
  identifier: string,
): Promise<{ maskedName: string; maskedNameEn: string | null }> {
  const response = await apiClient.post(ENDPOINTS.auth.lookupSecondaryRecord, {
    identifier_type: identifierType,
    identifier: identifier.trim(),
  });
  const data = response.data?.data ?? response.data;
  return {
    maskedName: String(data?.masked_name ?? ""),
    maskedNameEn: data?.masked_name_en ? String(data.masked_name_en) : null,
  };
}

export type AuthResponse = {
  user: AuthUser;
  token: string;
};

export function isUserVerified(user: AuthUser | null | undefined): boolean | undefined {
  if (isAccountVerificationBypassed()) return true;

  if (!user) return undefined;
  if (typeof user.is_verified === "boolean") return user.is_verified;
  if (typeof user.verified === "boolean") return user.verified;
  if (user.email_verified_at !== undefined && user.email_verified_at !== null) return true;

  // Do not automatically force false just because email_verified_at is null
  // unless backend explicitly returns is_verified:false or verified:false.
  if (user.email_verified_at === null) return undefined;

  return undefined;
}

export function extractRoleName(userRaw: Record<string, unknown> | null | undefined): UserRole {
  if (!userRaw) return "student";

  let extracted: unknown = "student";

  if (typeof userRaw.role === "string") {
    extracted = userRaw.role;
  } else if (
    userRaw.role &&
    typeof userRaw.role === "object" &&
    "name" in (userRaw.role as object) &&
    typeof (userRaw.role as { name: unknown }).name === "string"
  ) {
    extracted = (userRaw.role as { name: string }).name;
  } else if (Array.isArray(userRaw.roles) && userRaw.roles.length > 0) {
    const firstRole = userRaw.roles[0];
    if (typeof firstRole === "string") {
      extracted = firstRole;
    } else if (
      firstRole &&
      typeof firstRole === "object" &&
      "name" in (firstRole as object) &&
      typeof (firstRole as { name: unknown }).name === "string"
    ) {
      extracted = (firstRole as { name: string }).name;
    }
  }

  return normalizeRole(extracted) || "student";
}

export function normalizeAuthUser(
  rawUser: Record<string, unknown> | null | undefined,
  outerPayload?: Record<string, unknown> | null
): AuthUser {
  const roleName = extractRoleName(rawUser);
  const rawVerified =
    rawUser?.is_verified ??
    rawUser?.verified ??
    outerPayload?.is_verified ??
    outerPayload?.verified;

  const rawEmailVerifiedAt =
    rawUser?.email_verified_at ?? outerPayload?.email_verified_at;

  const rawVerificationMethod =
    (rawUser?.verification_method as string) ??
    (outerPayload?.verification_method as string) ??
    null;

  const rawNationalId =
    (rawUser?.national_id as string) ??
    (rawUser?.nationalId as string) ??
    (outerPayload?.national_id as string) ??
    (outerPayload?.nationalId as string) ??
    ((rawUser?.personal_information as Record<string, unknown> | null | undefined)?.national_id as string) ??
    ((rawUser?.personal_information as Record<string, unknown> | null | undefined)?.nationalId as string) ??
    ((outerPayload?.personal_information as Record<string, unknown> | null | undefined)?.national_id as string) ??
    ((outerPayload?.personal_information as Record<string, unknown> | null | undefined)?.nationalId as string) ??
    undefined;

  const is_verified = isAccountVerificationBypassed()
    ? true
    : typeof rawVerified === "boolean"
    ? rawVerified
    : typeof rawEmailVerifiedAt !== "undefined" && rawEmailVerifiedAt !== null
    ? Boolean(rawEmailVerifiedAt)
    : undefined;

  const email_verified_at =
    typeof rawEmailVerifiedAt === "string"
      ? rawEmailVerifiedAt
      : rawEmailVerifiedAt === null
      ? null
      : undefined;

  return {
    id: (rawUser?.id as string | number) ?? "",
    name:
      (rawUser?.name as string) ??
      (rawUser?.full_name as string) ??
      (rawUser?.fullName as string) ??
      "",
    email: (rawUser?.email as string) ?? "",
    role: roleName,
    phone: (rawUser?.phone as string) ?? "",
    avatar: (rawUser?.avatar as string) ?? "",
    national_id: rawNationalId,
    is_verified,
    verified: is_verified,
    email_verified_at,
    verification_method: rawVerificationMethod,
    locale: rawUser?.locale === "ar" || rawUser?.locale === "en" ? rawUser.locale : null,
  };
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  const response = await apiClient.post(ENDPOINTS.auth.login, payload);
  const dataPayload = response.data?.data ?? response.data;
  const token = dataPayload?.access_token || dataPayload?.token || "";
  const rawUser = dataPayload?.user ?? dataPayload;
  const user = normalizeAuthUser(rawUser, dataPayload);
  return { user, token };
}

/** Saves the language the signed-in user chose, so emails and the next sign-ins use it. */
export async function saveLocale(locale: "ar" | "en"): Promise<void> {
  await apiClient.put(ENDPOINTS.auth.locale, { locale });
}

/**
 * The backend answers every registration the same way and returns no token, so that the
 * response never tells whether the identifier already has an account.
 */
export async function register(payload: RegisterPayload): Promise<void> {
  await apiClient.post(ENDPOINTS.auth.register, payload);
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await apiClient.get(ENDPOINTS.auth.me);
  const dataPayload = response.data?.data ?? response.data;
  const rawUser = dataPayload?.user ?? dataPayload;
  return normalizeAuthUser(rawUser, dataPayload);
}

export async function refreshToken(): Promise<string> {
  return refreshAuthToken();
}

export async function logout(): Promise<void> {
  try {
    await apiClient.post(ENDPOINTS.auth.logout);
  } catch {
    // ignore logout errors to ensure client cleanup
  }
}

export async function forgotPassword(email: string) {
  const response = await apiClient.post("/auth/forgot-password", { email });
  return response.data;
}

export async function resetPassword(payload: {
  token: string;
  email: string;
  password: string;
  passwordConfirmation: string;
}) {
  const response = await apiClient.post("/auth/reset-password", {
    token: payload.token,
    email: payload.email,
    password: payload.password,
    password_confirmation: payload.passwordConfirmation,
  });
  return response.data;
}

export async function sendOtp(payload: { channel: "email" | "sms" }): Promise<{
  alreadyVerified?: boolean;
}> {
  const response = await apiClient.post(ENDPOINTS.auth.sendOtp, payload);
  const dataPayload = response.data?.data ?? response.data;
  return {
    alreadyVerified:
      (response.data?.message as string)?.toLowerCase().includes("already verified") ||
      Boolean(dataPayload?.already_verified),
  };
}

export async function verifyOtp(payload: { code: string }): Promise<void> {
  await apiClient.post(ENDPOINTS.auth.verifyOtp, payload);
}

export async function resendVerificationEmail(email: string): Promise<void> {
  await apiClient.post(ENDPOINTS.auth.emailVerificationNotification, { email });
}

/** The identifier and the average come from the imported record only. */
export type RegistrationDetails = {
  fromRecord: boolean;
  name: string | null;
  identifierType: IdentifierType | null;
  identifier: string | null;
  average: number | null;
};

/** What a confirmation link belongs to. Reading it changes nothing. */
export async function getRegistrationDetails(token: string): Promise<RegistrationDetails> {
  const response = await apiClient.post(ENDPOINTS.auth.registerDetails, { token });
  const data = response.data?.data;
  return {
    fromRecord: Boolean(data?.from_record),
    name: data?.name ?? null,
    identifierType: data?.identifier_type ?? null,
    identifier: data?.identifier ?? null,
    average: data?.average ?? null,
  };
}

/** Creates the account of a waiting registration with the password chosen now. The token is single use. */
export async function confirmRegistration(token: string, password: string, passwordConfirmation: string): Promise<void> {
  await apiClient.post(ENDPOINTS.auth.registerConfirm, { token, password, password_confirmation: passwordConfirmation });
}

/** Drops a waiting registration the owner of the address did not ask for. */
export async function cancelRegistration(token: string): Promise<void> {
  await apiClient.post(ENDPOINTS.auth.registerCancel, { token });
}

export async function verifyEmailLink(
  id: string | number,
  hash: string
): Promise<void> {
  await apiClient.get(ENDPOINTS.auth.emailVerify(id, hash));
}