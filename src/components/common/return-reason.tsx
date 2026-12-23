"use client";

import { useTranslations } from "next-intl";

// The two reasons the server composes itself; anything else is the employee's own text.
const SECONDARY_DATA = /^Secondary school data to correct \[([^\]]*)\]: ([\s\S]*)$/;
const NO_LONGER_ELIGIBLE =
  /^The confirmed secondary school data no longer qualifies for these programs: ([\s\S]*)\. Choose your programs again\.$/;
const FIELDS = ["graduation_year", "branch", "gender", "average", "certificate_mismatch"] as const;

export function ReturnReason({ reason }: { reason?: string | null }) {
  const t = useTranslations("studentStatusWorkflow");
  const fieldT = useTranslations("admin.secondaryRecordReview.returnFields");
  if (!reason?.trim()) return null;

  const secondary = SECONDARY_DATA.exec(reason);
  const programs = NO_LONGER_ELIGIBLE.exec(reason)?.[1];
  const fields = (secondary?.[1].split(",") ?? [])
    .map((value) => value.trim())
    .map((value) => FIELDS.find((field) => field === value))
    .filter((field) => field !== undefined)
    .map((field) => fieldT(field));

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 space-y-1 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
      <p className="font-bold">{t("returnReasonTitle")}</p>
      {fields.length > 0 && (
        <p>
          {t("returnReasonFields")}: {fields.join(t("returnReasonSeparator"))}
        </p>
      )}
      <p className="whitespace-pre-line break-words" dir="auto">
        {programs ? t("returnReasonNoLongerEligible", { programs }) : (secondary?.[2] ?? reason)}
      </p>
    </div>
  );
}
