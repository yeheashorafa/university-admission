"use client";

import { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { getRegistrationDetails, type RegistrationDetails } from "@/services/auth.service";

/** Whose account the link creates. A link that gives nothing is explained when the password is sent. */
export function RegistrationDetailsSection({ token }: { token: string }) {
  const [details, setDetails] = useState<RegistrationDetails | null>(null);

  useEffect(() => {
    let left = false;
    getRegistrationDetails(token)
      .then((loaded) => {
        if (!left) setDetails(loaded);
      })
      .catch(() => {});

    return () => {
      left = true;
    };
  }, [token]);

  return details?.name ? <RegistrationDetailsCard details={details} /> : null;
}

/** Text only: none of it can be changed here. */
export function RegistrationDetailsCard({ details }: { details: RegistrationDetails }) {
  const t = useTranslations("auth");

  return (
    <div data-testid="registration-details" className="space-y-3 rounded-lg border border-border bg-muted/50 p-4 text-start">
      {details.fromRecord && (
        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
          <Lock className="size-3" aria-hidden="true" />
          {t("verifiedNameSource")}
        </span>
      )}
      <dl className="space-y-3">
        <Detail label={t("detailsName")} value={details.name} />
        {details.identifier && (
          <Detail label={t(details.identifierType === "passport" ? "identifierTypePassport" : "nationalId")} value={details.identifier} />
        )}
        {details.average !== null && <Detail label={t("detailsAverage")} value={`${details.average}%`} />}
      </dl>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="text-base font-semibold text-foreground">
        <bdi>{value}</bdi>
      </dd>
    </div>
  );
}
