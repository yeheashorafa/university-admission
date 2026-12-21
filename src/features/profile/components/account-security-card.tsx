"use client";

import { useTranslations } from "next-intl";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { useMyProfileQuery } from "@/hooks/queries/use-profile-queries";
import { useCurrentAuth } from "@/hooks/use-current-auth";

/** A number is verified only when a code sent to it verified the account; registering just enters it. */
export function phoneStatus(phone: string | undefined, verificationMethod: string | null | undefined) {
  return {
    label: phone && verificationMethod === "phone" ? ("phoneVerified" as const) : ("phoneEntered" as const),
    checked: Boolean(phone),
  };
}

export function AccountSecurityCard() {
  const messagesT = useTranslations();
  const t = useTranslations("profile");

  const { data: profile } = useMyProfileQuery();
  const { user } = useCurrentAuth();

  const isEmailVerified = Boolean(profile?.email);
  const phone = phoneStatus(profile?.phone, user?.verification_method);

  const lastLoginDisplay = messagesT("profile.academicSummaryCard.div2");
  const accountCreatedDisplay = messagesT("profile.academicSummaryCard.div2");

  return (
    <section className="rounded-xl border border-border bg-card p-6 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]">
      <h2 className="mb-5 flex items-center gap-2 text-xl font-bold text-primary">
        <ShieldCheck className="size-6 text-secondary" />
        {t("accountSecurity")}
      </h2>

      <div className="mb-5 space-y-3">
        <SecurityStatus
          label={t("emailVerified")}
          checked={isEmailVerified}
        />

        <SecurityStatus
          label={t(phone.label)}
          checked={phone.checked}
        />
      </div>

      <div className="space-y-3 rounded-lg border border-border bg-muted/50 p-4">
        <InfoRow label={t("lastLogin")} value={lastLoginDisplay} />
        <InfoRow label={t("accountCreated")} value={accountCreatedDisplay} />
      </div>
    </section>
  );
}

type SecurityStatusProps = {
  label: string;
  checked: boolean;
};

function SecurityStatus({ label, checked }: SecurityStatusProps) {
  return (
    <div className="flex items-center gap-3">
      <CheckCircle2
        className={
          checked ? "size-5 text-primary" : "size-5 text-muted-foreground"
        }
      />

      <span className="text-sm font-medium text-foreground">{label}</span>
    </div>
  );
}

type InfoRowProps = {
  label: string;
  value: string;
};

function InfoRow({ label, value }: InfoRowProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold text-foreground font-mono">{value}</span>
    </div>
  );
}