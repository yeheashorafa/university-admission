"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useStudentAiConsent } from "@/hooks/queries/use-ai-consent-queries";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import { AiConsentCard, isCurrentConsent } from "./ai-consent-card";
import { forgetConsentAnswers, isPostponed, postpone, rememberShownForWithdrawal, wasShownForWithdrawal } from "./ai-consent-prompt-state";

/** Asks a student whose consent does not match the current version, on whichever student page they open. */
export function AiConsentPrompt() {
  const { user } = useCurrentAuth();
  const consent = useStudentAiConsent();
  const pathname = usePathname();
  const current = isCurrentConsent(consent);

  useEffect(() => {
    if (current && user) forgetConsentAnswers(user.id);
  }, [current, user]);

  const data = consent.query.data;
  if (!user || !consent.enabled || !consent.query.isSuccess || !data || current) return null;
  // Names one withdrawal under one version: a new version, or withdrawing again, is shown again.
  const withdrawal = !data.granted && data.withdrawn_at ? `${data.required_version}:${data.withdrawn_at}` : null;

  return (
    <PromptOnPage key={`${pathname}:${withdrawal}`} userId={user.id} withdrawal={withdrawal}>
      {(onLater) => <AiConsentCard consent={consent} onLater={onLater} />}
    </PromptOnPage>
  );
}

/**
 * One page view of the prompt. "Later" hides it until the next sign-in. A student who withdrew sees one such
 * view; the application page keeps the card.
 */
function PromptOnPage({ userId, withdrawal, children }: { userId: string | number; withdrawal: string | null; children: (onLater: () => void) => React.ReactNode }) {
  const [hidden, setHidden] = useState(() => isPostponed(userId) || (withdrawal !== null && wasShownForWithdrawal(userId, withdrawal)));

  useEffect(() => {
    if (withdrawal !== null && !hidden) rememberShownForWithdrawal(userId, withdrawal);
  }, [userId, withdrawal, hidden]);

  if (hidden) return null;

  return (
    <div data-testid="ai-consent-prompt" className="mx-auto w-full max-w-5xl px-4 pt-6">
      {children(() => {
        postpone(userId);
        setHidden(true);
      })}
    </div>
  );
}
