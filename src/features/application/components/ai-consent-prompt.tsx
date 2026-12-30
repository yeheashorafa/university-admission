"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useStudentAiConsent } from "@/hooks/queries/use-ai-consent-queries";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import { AiConsentCard, isCurrentConsent } from "./ai-consent-card";
import { forgetConsentAnswers, rememberShownForWithdrawal, wasShownForWithdrawal } from "./ai-consent-prompt-state";

// The session that answered "later". It is kept in memory only, so the next sign-in or page load asks again.
let postponedSession: string | null = null;

/** Asks a student whose consent does not match the current version, on whichever student page they open. */
export function AiConsentPrompt() {
  const { user, token } = useCurrentAuth();
  const consent = useStudentAiConsent();
  const pathname = usePathname();
  const [postponed, setPostponed] = useState(postponedSession);
  const current = isCurrentConsent(consent);

  useEffect(() => {
    if (current && user) forgetConsentAnswers(user.id);
  }, [current, user]);

  const data = consent.query.data;
  if (!user || !consent.enabled || !consent.query.isSuccess || !data || current || postponed === token) return null;
  // Names one withdrawal under one version: a new version, or withdrawing again, is shown again.
  const withdrawal = !data.granted && data.withdrawn_at ? `${data.required_version}:${data.withdrawn_at}` : null;

  return (
    <PromptOnPage key={`${pathname}:${withdrawal}`} userId={user.id} withdrawal={withdrawal}>
      <AiConsentCard
        consent={consent}
        onLater={() => {
          postponedSession = token;
          setPostponed(token);
        }}
      />
    </PromptOnPage>
  );
}

/** One page view of the prompt. A student who withdrew sees one such view; the application page keeps the card. */
function PromptOnPage({ userId, withdrawal, children }: { userId: string | number; withdrawal: string | null; children: React.ReactNode }) {
  const [seenBefore] = useState(() => withdrawal !== null && wasShownForWithdrawal(userId, withdrawal));

  useEffect(() => {
    if (withdrawal !== null && !seenBefore) rememberShownForWithdrawal(userId, withdrawal);
  }, [userId, withdrawal, seenBefore]);

  if (seenBefore) return null;

  return <div data-testid="ai-consent-prompt" className="mx-auto w-full max-w-5xl px-4 pt-6">{children}</div>;
}
