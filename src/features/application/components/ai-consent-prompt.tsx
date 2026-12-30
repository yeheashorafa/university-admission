"use client";

import { useState } from "react";
import { useStudentAiConsent } from "@/hooks/queries/use-ai-consent-queries";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import { AiConsentCard, isCurrentConsent } from "./ai-consent-card";

// The session that answered "later". It is kept in memory only, so the next sign-in or page load asks again.
let postponedSession: string | null = null;

/** Asks a student whose consent does not match the current version, on whichever student page they open. */
export function AiConsentPrompt() {
  const { token } = useCurrentAuth();
  const consent = useStudentAiConsent();
  const [postponed, setPostponed] = useState(postponedSession);

  if (!consent.enabled || !consent.query.isSuccess || isCurrentConsent(consent) || postponed === token) return null;

  return (
    <div data-testid="ai-consent-prompt" className="mx-auto w-full max-w-5xl px-4 pt-6">
      <AiConsentCard
        consent={consent}
        onLater={() => {
          postponedSession = token;
          setPostponed(token);
        }}
      />
    </div>
  );
}
