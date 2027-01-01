import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { APP_TIME_ZONE } from "../src/lib/datetime";
import { soleOfferedPath } from "../src/features/application/utils/offered-path";
import { AdmissionTypeStep } from "../src/features/application/components/steps/admission-type-step";
import { QualificationDataStep } from "../src/features/application/components/steps/qualification-data-step";
import { DEFAULT_QUALIFICATION_DATA } from "../src/features/application/constants/qualification.constants";
import { AiAutoApprovalCard } from "../src/features/admin/ai-providers/auto-approval-card";
import { getAiProviders } from "../src/services/admin-ai-providers.service";
import { apiClient } from "../src/lib/api/client";
import arMessages from "../src/messages/ar.json" with { type: "json" };
import enMessages from "../src/messages/en.json" with { type: "json" };

const path = { id: 9, code: "anything", name_ar: "التحاق ببكالوريوس — شهادة ثانوية عامة", name_en: "Bachelor admission" };

function render(element: React.ReactElement, locale: "ar" | "en") {
  return renderToStaticMarkup(
    React.createElement(
      NextIntlClientProvider,
      { locale, timeZone: APP_TIME_ZONE, messages: locale === "ar" ? arMessages : enMessages, onError: (error) => { throw error; } },
      React.createElement(QueryClientProvider, { client: new QueryClient() }, element),
    ),
  );
}

test("the wizard uses the one path the server offers, whatever its code", () => {
  assert.equal(soleOfferedPath([path]), path);
});

test("the wizard has no path when the server offers none or more than one", () => {
  assert.equal(soleOfferedPath(undefined), undefined);
  assert.equal(soleOfferedPath([]), undefined);
  assert.equal(soleOfferedPath([path, { ...path, id: 10 }]), undefined);
});

test("the wizard sends the offered path and names no type code", () => {
  const wizard = readFileSync(new URL("../src/features/application/components/application-wizard.tsx", import.meta.url), "utf8");
  assert.match(wizard, /soleOfferedPath\(applicationTypesQuery\.data\)/);
  assert.match(wizard, /applicationTypeId: offeredPath\?\.id/);
  assert.doesNotMatch(wizard, /new_admission/);
});

test("step 2 names the path and offers nothing to choose", () => {
  for (const [locale, name] of [["ar", path.name_ar], ["en", path.name_en]] as const) {
    const html = render(React.createElement(AdmissionTypeStep, { pathName: name }), locale);
    assert.ok(html.includes(name), locale);
    assert.doesNotMatch(html, /<button|<select|<input/);
  }
});

test("step 1 offers no qualification or study level to choose", () => {
  const html = render(React.createElement(QualificationDataStep, { data: DEFAULT_QUALIFICATION_DATA, record: null, recordStatus: "loading" }), "en");
  assert.doesNotMatch(html, /<select|<option/);
});

// The owner approved this wording: a change here needs a new approval.
const approvedWarning = {
  ar: {
    title: "القبول الآلي غير جاهز للتشغيل",
    trial_not_completed: "لم تكتمل تجربة قياس دقة الذكاء الاصطناعي، فقد يقبل طلبات بالخطأ، والقبول نهائي لا يتراجع عنه النظام.",
    enableConfirm: "تشغيل رغم ذلك",
  },
  en: {
    title: "Automatic approval is not ready to turn on",
    trial_not_completed: "The trial that measures the AI's accuracy is not finished, so it may accept applications by mistake, and acceptance is final — the system cannot reverse it.",
    enableConfirm: "Turn on anyway",
  },
};

test("the automatic approval card shows the approved warning while something blocks it, in both languages", () => {
  for (const [locale, messages] of [["ar", arMessages], ["en", enMessages]] as const) {
    const approved = approvedWarning[locale];
    assert.deepEqual((messages.adminAiProviders.autoApproval as Record<string, unknown>).blockers, approved);
    for (const enabled of [false, true]) {
      const html = render(React.createElement(AiAutoApprovalCard, { enabled, blockers: ["trial_not_completed"] }), locale).replaceAll("&#x27;", "'");
      assert.match(html, /role="alert"/);
      assert.ok(html.includes(approved.title) && html.includes(approved.trial_not_completed), locale);
      assert.doesNotMatch(html, /type="checkbox"[^>]*disabled=""/);
    }
    assert.doesNotMatch(render(React.createElement(AiAutoApprovalCard, { enabled: false, blockers: [] }), locale), /role="alert"/);
  }
});

test("turning automatic approval on asks for confirmation while something blocks it", () => {
  const card = readFileSync(new URL("../src/features/admin/ai-providers/auto-approval-card.tsx", import.meta.url), "utf8");
  assert.match(card, /if \(!enabled && warnings\.length > 0\) \{[\s\S]*?confirmButtonText: t\("blockers\.enableConfirm"\)[\s\S]*?if \(!res\.isConfirmed\) return;[\s\S]*?toggle\.mutateAsync\(!enabled\)/);
});

test("the provider list passes the known blockers through", async () => {
  const original = apiClient.get;
  const answer = (extra: object) => {
    apiClient.get = (async () => ({ data: { data: { active_provider_id: null, providers: [], ...extra } } })) as unknown as typeof apiClient.get;
  };
  try {
    answer({ auto_approval_blockers: ["trial_not_completed", "unknown_code"] });
    assert.deepEqual((await getAiProviders()).auto_approval_blockers, ["trial_not_completed"]);
    answer({});
    assert.equal((await getAiProviders()).auto_approval_blockers, undefined);
  } finally {
    apiClient.get = original;
  }
});

test("the program form requires a degree level and sends it when the program is created", () => {
  const form = readFileSync(new URL("../src/features/admin/programs/components/admin-program-form.tsx", import.meta.url), "utf8");
  assert.match(form, /if \(!degreeLevel\) \{\s*return failValidation\(\{ section: "study", field: "degree_level"/);
  const page = readFileSync(new URL("../src/features/admin/programs/form-page.tsx", import.meta.url), "utf8");
  assert.match(page, /degree_level: values\.details\.degreeLevel/);
});
