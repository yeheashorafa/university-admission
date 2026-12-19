"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Eye,
  EyeOff,
  IdCard,
  Loader2,
  LockKeyhole,
  Mail,
  Phone,
  UserPlus,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { routes, withLocale } from "@/constants/routes";
import { extractApiError } from "@/lib/api/api-error";
import { isValidNationalId, isValidPersonName, NATIONAL_ID_LENGTH } from "@/lib/personal-data";
import { formatEnglishFullName } from "@/features/application/utils/english-name";
import { useAuthStore } from "@/stores/auth.store";
import { useLocale, useTranslations } from "next-intl";
import { SubmitHandler } from "@/lib/utils";
import { getDashboardRouteByRole } from "@/constants/role-navigation";
import {
  isUserVerified,
  lookupSecondaryRecord,
  type IdentifierType,
  type RegisterPayload,
} from "@/services/auth.service";

type Residence = "inside_gaza" | "outside_gaza";

type FieldErrors = {
  identifier?: string;
  name?: string;
  nameEn?: string;
  email?: string;
  phone?: string;
  password?: string;
  passwordConfirmation?: string;
};

type RegisterFormProps = {
  /** Starting state, for rendering a given stage (server render, tests). */
  initialState?: {
    identifierType?: IdentifierType;
    residence?: Residence;
    identifier?: string;
    verifiedName?: string | null;
    verifiedNameEn?: string | null;
    /** The identifier was checked and has no imported record: the student types the name. */
    noRecord?: boolean;
    lookupError?: string | null;
  };
};

export function RegisterForm({ initialState }: RegisterFormProps = {}) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();

  const register = useAuthStore((state) => state.register);

  // First question: does the student hold a Palestinian ID? It decides the identifier asked for.
  const [hasPalestinianId, setHasPalestinianId] = useState<boolean | null>(
    initialState?.identifierType === undefined ? null : initialState.identifierType === "national_id",
  );
  // Second question: where the student lives now. Extra information; it never changes the identifier.
  const [residence, setResidence] = useState<Residence | null>(initialState?.residence ?? null);
  const identifierType: IdentifierType = hasPalestinianId === false ? "passport" : "national_id";
  const [identifier, setIdentifier] = useState(initialState?.identifier ?? "");
  // The name comes from the record found for the identifier; the form shows it, never asks for it.
  const [verifiedName, setVerifiedName] = useState<string | null>(initialState?.verifiedName ?? null);
  const [verifiedNameEn, setVerifiedNameEn] = useState<string | null>(initialState?.verifiedNameEn ?? null);
  // No imported record for the identifier: the account is still created and the student types the name.
  const [noRecord, setNoRecord] = useState(initialState?.noRecord ?? false);
  const [fullNameAr, setFullNameAr] = useState("");
  const [fullNameEn, setFullNameEn] = useState("");
  const identifierChecked = Boolean(verifiedName) || noRecord;
  const [isVerifying, setIsVerifying] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(initialState?.lookupError ?? null);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const clearFieldError = (field: keyof FieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (formError) {
      setFormError(null);
    }
  };

  const resetVerification = () => {
    setVerifiedName(null);
    setVerifiedNameEn(null);
    setNoRecord(false);
    setLookupError(null);
    setFormError(null);
    setFieldErrors({});
  };

  async function handleVerify() {
    const value = identifier.trim();
    setLookupError(null);
    if (hasPalestinianId === null) {
      setLookupError(t("hasPalestinianIdRequired"));
      return;
    }
    if (!value) {
      setLookupError(t("identifierRequired"));
      return;
    }
    if (!residence) {
      setLookupError(t("residenceRequired"));
      return;
    }
    if (identifierType === "national_id" && !isValidNationalId(value)) {
      setLookupError(t("nationalIdNineDigits", { length: NATIONAL_ID_LENGTH }));
      return;
    }
    setIsVerifying(true);
    try {
      const { maskedName, maskedNameEn } = await lookupSecondaryRecord(identifierType, value);
      if (!maskedName) {
        setNoRecord(true);
        return;
      }
      setVerifiedName(maskedName);
      setVerifiedNameEn(maskedNameEn);
    } catch (error) {
      const apiError = extractApiError(error);
      if (apiError.status === 429 || apiError.reasonCode === "secondary_record_lookup_blocked") {
        setLookupError(t("lookupRateLimited"));
      } else if (apiError.reasonCode === "secondary_record_not_found" || apiError.status === 404) {
        // No imported record is not a refusal any more: the account is created and the student types the name.
        setNoRecord(true);
      } else {
        setLookupError(t("recordNotFound"));
      }
    } finally {
      setIsVerifying(false);
    }
  }

  async function handleSubmit(event: SubmitHandler) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const newFieldErrors: FieldErrors = {};

    if (!identifierChecked) {
      newFieldErrors.identifier = t("verifyFirstNote");
    }

    if (noRecord && fullNameAr.trim().replace(/\s+/g, " ").split(" ").filter(Boolean).length < 2) {
      newFieldErrors.name = t("nameArRequired");
    } else if (noRecord && !isValidPersonName(fullNameAr)) {
      newFieldErrors.name = t("nameLettersOnly");
    }

    if (noRecord && fullNameEn.trim() && !isValidPersonName(fullNameEn)) {
      newFieldErrors.nameEn = t("nameLettersOnly");
    }

    if (!email.trim()) {
      newFieldErrors.email = t("emailRequired");
    } else if (!email.includes("@") || !email.includes(".")) {
      newFieldErrors.email =
        t("invalidEmailFormat");
    }

    if (!phone.trim()) {
      newFieldErrors.phone = t("phoneNumberRequired");
    }

    if (!password) {
      newFieldErrors.password = t("passwordRequired");
    } else if (password.length < 8) {
      newFieldErrors.password = t("passwordMin");
    }

    if (!passwordConfirmation) {
      newFieldErrors.passwordConfirmation = t("passwordConfirmationRequired");
    } else if (password !== passwordConfirmation) {
      newFieldErrors.passwordConfirmation = t("passwordsDoNotMatch");
    }

    if (Object.keys(newFieldErrors).length > 0) {
      setFieldErrors(newFieldErrors);
      const generalMsg = t("checkHighlightedFields");
      setFormError(generalMsg);
      toast.error(generalMsg);
      return;
    }

    setIsSubmitting(true);

    const payload: RegisterPayload = {
      has_palestinian_id: hasPalestinianId === true,
      current_residence: residence ?? "inside_gaza",
      identifier_type: identifierType,
      ...(identifierType === "passport"
        ? { passport_number: identifier.trim() }
        : { national_id: identifier.trim() }),
      ...(noRecord
        ? {
            name: fullNameAr.trim().replace(/\s+/g, " "),
            ...(fullNameEn.trim() ? { name_en: fullNameEn.trim().replace(/\s+/g, " ") } : {}),
          }
        : {}),
      email: email.trim(),
      phone: phone.trim(),
      password: password,
      password_confirmation: passwordConfirmation,
    };

    try {
      const user = await register(payload);

      toast.success(t("accountCreatedSuccessfully"));

      if (isUserVerified(user) === false) {
        router.replace(withLocale(locale, routes.verifyOtp));
        return;
      }

      const targetRoute = getDashboardRouteByRole(user.role);
      router.replace(withLocale(locale, targetRoute));
    } catch (error) {
      const apiError = extractApiError(error);
      const backendErrors = apiError.errors;

      const mappedFieldErrors: FieldErrors = {};

      if (backendErrors) {
        if (backendErrors.email?.[0]) {
          mappedFieldErrors.email = backendErrors.email[0];
        }
        if (backendErrors.phone?.[0]) {
          mappedFieldErrors.phone = backendErrors.phone[0];
        }
        if (backendErrors.name?.[0]) {
          mappedFieldErrors.name = backendErrors.name[0];
        }
        if (backendErrors.name_en?.[0]) {
          mappedFieldErrors.nameEn = backendErrors.name_en[0];
        }
        // Only format problems arrive here; a linked identifier is answered with the reason code below.
        if (backendErrors.national_id?.[0] || backendErrors.passport_number?.[0]) {
          mappedFieldErrors.identifier = backendErrors.national_id?.[0] ?? backendErrors.passport_number?.[0];
        }
        if (backendErrors.password?.[0]) {
          mappedFieldErrors.password = backendErrors.password[0];
        }
        if (backendErrors.password_confirmation?.[0]) {
          mappedFieldErrors.passwordConfirmation =
            backendErrors.password_confirmation[0];
        }
      }

      if (apiError.reasonCode === "secondary_record_not_found") {
        // Refused identifier: back to the verification step with the same neutral message.
        setVerifiedName(null);
        setVerifiedNameEn(null);
        setNoRecord(false);
        setLookupError(t("recordNotFound"));
        setFieldErrors({});
        setFormError(null);
        return;
      }

      setFieldErrors(mappedFieldErrors);

      const hasMappedFieldErrors = Object.keys(mappedFieldErrors).length > 0;
      const generalMsg = hasMappedFieldErrors
        ? t("checkHighlightedFields")
        : apiError.message || t("registerFailed");

      setFormError(generalMsg);
      toast.error(generalMsg);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="w-full rounded-3xl border border-border bg-card p-6 shadow-[0px_10px_35px_rgba(0,77,64,0.08)] md:p-8">
      <div className="mb-7">
        <h1 className="text-3xl font-bold text-primary">
          {t("registerTitle")}
        </h1>

        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {t("registerShortDescription")}
        </p>
      </div>

      {formError && (
        <div className="mb-6 flex items-center gap-3 rounded-[18px] border border-destructive/30 bg-destructive/10 p-4 text-sm font-semibold text-destructive">
          <AlertCircle className="size-5 shrink-0 text-destructive" />
          <span>{formError}</span>
        </div>
      )}

      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <fieldset>
          <legend className="mb-2 block text-sm font-medium text-muted-foreground">
            {t("hasPalestinianIdLabel")}
          </legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup">
            {([true, false] as const).map((answer) => (
              <label
                key={String(answer)}
                className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-center text-sm font-semibold transition ${
                  hasPalestinianId === answer
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-input text-muted-foreground hover:border-primary/40"
                } ${identifierChecked ? "pointer-events-none opacity-60" : ""}`}
              >
                <input
                  type="radio"
                  name="has_palestinian_id"
                  value={String(answer)}
                  checked={hasPalestinianId === answer}
                  disabled={identifierChecked}
                  onChange={() => {
                    setHasPalestinianId(answer);
                    setIdentifier("");
                    resetVerification();
                  }}
                  className="size-4 accent-primary"
                />
                {answer ? t("hasPalestinianIdYes") : t("hasPalestinianIdNo")}
              </label>
            ))}
          </div>
        </fieldset>

        {hasPalestinianId !== null && (
        <div>
          <label
            htmlFor="identifier"
            className="mb-2 block text-sm font-medium text-muted-foreground"
          >
            {identifierType === "national_id" ? t("identifierTypeNationalId") : t("identifierTypePassport")}
          </label>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <IdCard className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
              <input
                id="identifier"
                type="text"
                dir="ltr"
                maxLength={identifierType === "national_id" ? NATIONAL_ID_LENGTH : 20}
                inputMode={identifierType === "national_id" ? "numeric" : "text"}
                value={identifier}
                readOnly={identifierChecked}
                onChange={(event) => {
                  setIdentifier(event.target.value);
                  setLookupError(null);
                  clearFieldError("identifier");
                }}
                placeholder={
                  identifierType === "national_id"
                    ? t("identifierPlaceholderNationalId")
                    : t("identifierPlaceholderPassport")
                }
                className={`h-12 w-full rounded-lg border bg-card px-4 ps-10 text-base outline-none transition placeholder:text-muted-foreground/50 ${
                  lookupError || fieldErrors.identifier
                    ? "border-destructive focus:border-destructive focus:ring-1 focus:ring-destructive"
                    : "border-input focus:border-primary focus:ring-1 focus:ring-primary"
                } ${identifierChecked ? "bg-muted text-muted-foreground" : ""}`}
              />
            </div>
            {identifierChecked ? (
              <button
                type="button"
                onClick={() => {
                  setIdentifier("");
                  resetVerification();
                }}
                className="h-12 shrink-0 rounded-lg border border-input px-4 text-sm font-bold text-foreground transition hover:bg-muted"
              >
                {t("changeIdentifier")}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleVerify}
                disabled={isVerifying}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isVerifying ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                {isVerifying ? t("verifyingIdentifier") : t("verifyIdentifier")}
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {hasPalestinianId ? t("nationalIdHint", { length: NATIONAL_ID_LENGTH }) : t("passportHint")}
          </p>
          {(lookupError || fieldErrors.identifier) && (
            <p role="alert" className="mt-2 text-sm font-medium text-destructive">
              {lookupError || fieldErrors.identifier}
            </p>
          )}
        </div>
        )}

        {hasPalestinianId !== null && (
          <fieldset>
            <legend className="mb-2 block text-sm font-medium text-muted-foreground">
              {t("residenceLabel")}
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup">
              {(["inside_gaza", "outside_gaza"] as const).map((place) => (
                <label
                  key={place}
                  className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-center text-sm font-semibold transition ${
                    residence === place
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-input text-muted-foreground hover:border-primary/40"
                  } ${identifierChecked ? "pointer-events-none opacity-60" : ""}`}
                >
                  <input
                    type="radio"
                    name="current_residence"
                    value={place}
                    checked={residence === place}
                    disabled={identifierChecked}
                    onChange={() => {
                      setResidence(place);
                      setLookupError(null);
                    }}
                    className="size-4 accent-primary"
                  />
                  {place === "inside_gaza" ? t("residenceInsideGaza") : t("residenceOutsideGaza")}
                </label>
              ))}
            </div>
          </fieldset>
        )}


        {identifierChecked && (
          <>
            {noRecord && (
              <div data-testid="typed-name" className="space-y-4">
                <div
                  role="note"
                  className="flex items-start gap-2.5 rounded-lg border border-amber-300/60 bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{t("noRecordNote")}</span>
                </div>
                <div>
                  <label htmlFor="full-name-ar" className="mb-2 block text-sm font-medium text-muted-foreground">
                    {t("nameArLabel")}
                  </label>
                  <input
                    id="full-name-ar"
                    type="text"
                    dir="rtl"
                    autoComplete="name"
                    value={fullNameAr}
                    onChange={(event) => {
                      setFullNameAr(event.target.value);
                      clearFieldError("name");
                    }}
                    placeholder={t("nameArPlaceholder")}
                    className={`h-12 w-full rounded-lg border bg-card px-4 text-base outline-none transition placeholder:text-muted-foreground/50 ${
                      fieldErrors.name
                        ? "border-destructive focus:border-destructive focus:ring-1 focus:ring-destructive"
                        : "border-input focus:border-primary focus:ring-1 focus:ring-primary"
                    }`}
                  />
                  {fieldErrors.name && (
                    <p className="mt-1 text-xs text-destructive font-medium">{fieldErrors.name}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="full-name-en" className="mb-2 block text-sm font-medium text-muted-foreground">
                    {t("nameEnLabel")}
                  </label>
                  <input
                    id="full-name-en"
                    type="text"
                    dir="ltr"
                    value={fullNameEn}
                    onChange={(event) => {
                      setFullNameEn(event.target.value);
                      clearFieldError("nameEn");
                    }}
                    placeholder={t("nameEnPlaceholder")}
                    className="h-12 w-full rounded-lg border border-input bg-card px-4 text-base outline-none transition placeholder:text-muted-foreground/50 focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                  {fieldErrors.nameEn && (
                    <p role="alert" className="mt-1 text-xs text-destructive font-medium">{fieldErrors.nameEn}</p>
                  )}
                  {fullNameEn.trim() && (
                    <p data-testid="english-name-preview" dir="ltr" className="mt-2 text-xs text-muted-foreground">
                      {t("nameEnPreview")}: <span className="font-semibold text-foreground">{formatEnglishFullName(fullNameEn)}</span>
                    </p>
                  )}
                </div>
              </div>
            )}
            {verifiedName && (
            <div data-testid="verified-name">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-muted-foreground">{t("verifiedNameLabel")}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                  <Lock className="size-3" aria-hidden="true" />
                  {t("verifiedNameSource")}
                </span>
              </div>
              <div
                aria-readonly="true"
                dir="auto"
                className="flex min-h-12 items-center rounded-lg border border-border bg-muted/50 px-4 text-base font-semibold text-foreground"
              >
                {verifiedName}
              </div>
              {verifiedNameEn && (
                <div
                  aria-readonly="true"
                  dir="ltr"
                  className="mt-2 flex min-h-12 items-center rounded-lg border border-border bg-muted/50 px-4 text-base font-semibold text-foreground"
                >
                  {verifiedNameEn}
                </div>
              )}
              <p className="mt-2 text-xs text-muted-foreground">{t("maskedNameNote")}</p>
            </div>
            )}

        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-sm font-medium text-muted-foreground"
          >
            {t("emailAddress")}
          </label>

          <div className="relative">
            <Mail className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearFieldError("email");
              }}
              placeholder={t("emailPlaceholder")}
              dir="ltr"
              className={`h-12 w-full rounded-lg border bg-card px-4 ps-10 text-base outline-none transition ${
                fieldErrors.email
                  ? "border-destructive focus:border-destructive focus:ring-1 focus:ring-destructive"
                  : "border-input focus:border-primary focus:ring-1 focus:ring-primary"
              }`}
            />
          </div>
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-destructive font-medium">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="phone"
            className="mb-2 block text-sm font-medium text-muted-foreground"
          >
            {t("phoneNumber")}
          </label>

          <div className="relative">
            <Phone className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />

            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                clearFieldError("phone");
              }}
              placeholder={t("phonePlaceholder")}
              dir="ltr"
              className={`h-12 w-full rounded-lg border bg-card px-4 ps-10 text-base outline-none transition ${
                fieldErrors.phone
                  ? "border-destructive focus:border-destructive focus:ring-1 focus:ring-destructive"
                  : "border-input focus:border-primary focus:ring-1 focus:ring-primary"
              }`}
            />
          </div>
          {fieldErrors.phone && (
            <p className="mt-1 text-xs text-destructive font-medium">
              {fieldErrors.phone}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-sm font-medium text-muted-foreground"
          >
            {t("password")}
          </label>

          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />

            <input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                clearFieldError("password");
              }}
              placeholder={t("passwordHint")}
              className={`h-12 w-full rounded-lg border bg-card px-4 pe-11 ps-10 text-base outline-none transition ${
                fieldErrors.password
                  ? "border-destructive focus:border-destructive focus:ring-1 focus:ring-destructive"
                  : "border-input focus:border-primary focus:ring-1 focus:ring-primary"
              }`}
            />

            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
              aria-label={t("togglePasswordVisibility")}
            >
              {showPassword ? (
                <EyeOff className="size-5" />
              ) : (
                <Eye className="size-5" />
              )}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="mt-1 text-xs text-destructive font-medium">
              {fieldErrors.password}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="password-confirmation"
            className="mb-2 block text-sm font-medium text-muted-foreground"
          >
            {t("confirmPassword")}
          </label>

          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />

            <input
              id="password-confirmation"
              type={showPassword ? "text" : "password"}
              value={passwordConfirmation}
              onChange={(event) => {
                setPasswordConfirmation(event.target.value);
                clearFieldError("passwordConfirmation");
              }}
              placeholder={t("reEnterPassword")}
              className={`h-12 w-full rounded-lg border bg-card px-4 ps-10 text-base outline-none transition ${
                fieldErrors.passwordConfirmation
                  ? "border-destructive focus:border-destructive focus:ring-1 focus:ring-destructive"
                  : "border-input focus:border-primary focus:ring-1 focus:ring-primary"
              }`}
            />
          </div>
          {fieldErrors.passwordConfirmation && (
            <p className="mt-1 text-xs text-destructive font-medium">
              {fieldErrors.passwordConfirmation}
            </p>
          )}
        </div>

        </>
        )}

        <button
          type="submit"
          disabled={isSubmitting || !identifierChecked}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-5 animate-spin" />
              {t("creatingAccount")}
            </>
          ) : (
            <>
              <UserPlus className="size-5" />
              {t("registerTitle")}
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t("alreadyHaveAccount")}{" "}
        <Link
          href={withLocale(locale, routes.login)}
          className="font-bold text-secondary transition hover:text-secondary/80"
        >
          {t("login")}
        </Link>
      </p>
    </section>
  );
}

