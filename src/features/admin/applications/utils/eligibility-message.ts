type Translator = (key: string, values?: Record<string, string | number>) => string;

// "Program 4: average below 80%": the one line the backend writes for each program a student does not qualify for.
const ELIGIBILITY_LINE = /^Program (\d+): (.+)$/;
const BELOW_MINIMUM = /^average below (.+)%$/;

const FIXED_REASON_KEYS: Record<string, string> = {
  "branch not accepted by this program": "eligibilityBranchNotAccepted",
  "gender not accepted by this program": "eligibilityGenderNotAccepted",
  "no admission threshold for this branch and gender": "eligibilityMissingThreshold",
  "a secondary-school average is required": "eligibilityMissingAverage",
};

/** The backend's program-eligibility sentence in the page language; any other message is returned unchanged. */
export function localizeEligibilityMessage(message: string, t: Translator): string {
  const line = ELIGIBILITY_LINE.exec(message.trim());
  if (!line) return message;

  const [, program, reason] = line;
  const fixedKey = FIXED_REASON_KEYS[reason];
  if (fixedKey) return t("eligibilityLine", { program, reason: t(fixedKey) });

  const minimum = BELOW_MINIMUM.exec(reason)?.[1];
  if (minimum !== undefined) return t("eligibilityLine", { program, reason: t("eligibilityBelowMinimum", { minimum }) });

  return message;
}
