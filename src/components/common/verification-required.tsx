"use client";

import { useTranslations } from "next-intl";
import { ShieldAlert } from "lucide-react";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import { isVerificationError } from "@/lib/api/api-error";
import { isUserVerified } from "@/services/auth.service";

/**
 * True when the backend says the student is not verified: either the user payload
 * carries an explicit unverified flag, or a request failed with the verification 403.
 */
export function useStudentNeedsVerification(error?: unknown): boolean {
  const { user } = useCurrentAuth();
  const flaggedUnverified = user ? isUserVerified(user) === false : false;
  return flaggedUnverified || (error != null && isVerificationError(error));
}

export function VerificationRequired() {
  const t = useTranslations("common.dataState");
  return (
    <div role="alert" className="flex flex-col items-center gap-3 p-10 text-center">
      <ShieldAlert className="size-8 text-amber-500" aria-hidden="true" />
      <h2 className="text-base font-bold text-amber-900 dark:text-amber-200">{t("verificationTitle")}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{t("verificationDescription")}</p>
    </div>
  );
}
