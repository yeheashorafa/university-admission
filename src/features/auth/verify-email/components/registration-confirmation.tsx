"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { routes, withLocale } from "@/constants/routes";
import { cancelRegistration, confirmRegistration } from "@/services/auth.service";
import { extractApiError, getApiErrorMessage } from "@/lib/api/api-error";
import { SubmitHandler } from "@/lib/utils";
import { RegistrationDetailsSection } from "./registration-details";

type Props = {
  token: string;
  /** Opened from the "I did not ask for this" link of the email. */
  cancelRequested: boolean;
};

const inputClass =
  "h-12 w-full rounded-lg border border-input bg-card px-4 text-base outline-none transition focus:border-primary focus:ring-1 focus:ring-primary";
const primaryClass =
  "flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-70";

/** The emailed link of a registration: the owner of the address chooses the password, or cancels. */
export function RegistrationConfirmation({ token, cancelRequested }: Props) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [outcome, setOutcome] = useState<"created" | "cancelled" | { error: string } | null>(null);

  async function send(action: () => Promise<void>, done: "created" | "cancelled") {
    setIsSending(true);
    setFieldError(null);
    try {
      await action();
      setOutcome(done);
    } catch (error) {
      const apiError = extractApiError(error);
      // A refused password or too many attempts leave the link usable; anything else ends here.
      if (apiError.status === 422 || apiError.status === 429) setFieldError(getApiErrorMessage(error));
      else setOutcome({ error: getApiErrorMessage(error) });
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(event: SubmitHandler) {
    event.preventDefault();
    if (password.length < 8) return setFieldError(t("passwordMin"));
    if (password !== passwordConfirmation) return setFieldError(t("passwordsDoNotMatch"));
    void send(() => confirmRegistration(token, password, passwordConfirmation), "created");
  }

  const cancelButton = (
    <button
      type="button"
      disabled={isSending}
      onClick={() => void send(() => cancelRegistration(token), "cancelled")}
      className={cancelRequested ? primaryClass : "w-full text-sm font-semibold text-muted-foreground underline hover:text-foreground"}
    >
      {t("notMyRequest")}
    </button>
  );

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-foreground">
      <div className="w-full max-w-md space-y-5 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        {outcome === "created" && (
          <>
            <CheckCircle2 className="mx-auto size-12 text-primary" />
            <h1 className="text-xl font-bold text-primary">{t("emailVerified")}</h1>
            <p className="text-sm text-muted-foreground">{t("emailVerifiedDescription")}</p>
          </>
        )}

        {outcome === "cancelled" && (
          <div role="status" className="space-y-5">
            <CheckCircle2 className="mx-auto size-12 text-primary" />
            <h1 className="text-xl font-bold text-primary">{t("requestCancelled")}</h1>
          </div>
        )}

        {typeof outcome === "object" && outcome !== null && (
          <>
            <XCircle className="mx-auto size-12 text-destructive" />
            <h1 className="text-xl font-bold text-destructive">{t("emailVerifyFailed")}</h1>
            <p role="alert" className="text-sm text-muted-foreground">{outcome.error}</p>
          </>
        )}

        {outcome === null && cancelRequested && (
          <>
            <p className="text-sm text-muted-foreground">{t("cancelRequestDescription")}</p>
            {fieldError && <p role="alert" className="text-sm font-medium text-destructive">{fieldError}</p>}
            {cancelButton}
          </>
        )}

        {outcome === null && !cancelRequested && (
          <>
            <h1 className="text-xl font-bold text-primary">{t("choosePasswordTitle")}</h1>
            <p className="text-sm text-muted-foreground">{t("choosePasswordDescription")}</p>
            <RegistrationDetailsSection token={token} />
            <form noValidate onSubmit={handleSubmit} className="space-y-4 text-start">
              <div>
                <label htmlFor="confirm-password" className="mb-2 block text-sm font-medium text-muted-foreground">{t("password")}</label>
                <input id="confirm-password" type="password" autoComplete="new-password" placeholder={t("passwordHint")} value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
              </div>
              <div>
                <label htmlFor="confirm-password-confirmation" className="mb-2 block text-sm font-medium text-muted-foreground">{t("confirmPassword")}</label>
                <input id="confirm-password-confirmation" type="password" autoComplete="new-password" placeholder={t("reEnterPassword")} value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} className={inputClass} />
              </div>
              {fieldError && <p role="alert" className="text-sm font-medium text-destructive">{fieldError}</p>}
              <button type="submit" disabled={isSending} className={primaryClass}>
                {isSending && <Loader2 className="size-4 animate-spin" />}
                {t("finishRegistration")}
              </button>
            </form>
            {cancelButton}
          </>
        )}

        <Link href={withLocale(locale, routes.login)} className="block text-sm font-bold text-secondary hover:text-secondary/80">
          {t("login")}
        </Link>
      </div>
    </main>
  );
}
