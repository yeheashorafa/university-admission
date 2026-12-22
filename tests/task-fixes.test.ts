import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { APP_TIME_ZONE } from "../src/lib/datetime";
import { AuthProvider, type CurrentAuthState } from "../src/hooks/use-current-auth";
import { userRoles } from "../src/constants/roles";
import { UsersFilterBar } from "../src/features/admin/users/components/users-filter-bar";
import { UserFormModal } from "../src/features/admin/users/components/user-form-modal";
import arMessages from "../src/messages/ar.json" with { type: "json" };
import enMessages from "../src/messages/en.json" with { type: "json" };

const adminAuth: CurrentAuthState = {
  isHydrated: true,
  user: { id: 7, name: "Test Admin", role: userRoles.admin },
  token: "test-token",
  role: userRoles.admin,
  isAuthenticated: true,
};

function render(element: React.ReactElement, locale: "ar" | "en" = "ar") {
  return renderToStaticMarkup(
    React.createElement(
      NextIntlClientProvider,
      { locale, timeZone: APP_TIME_ZONE, messages: locale === "ar" ? arMessages : enMessages },
      React.createElement(AuthProvider, { value: adminAuth }, element),
    ),
  );
}

test("the users page has no duplicate element id", () => {
  const markup = render(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(UsersFilterBar, { search: "", role: "", onSearchChange() {}, onFilterChange() {}, onReset() {} }),
      React.createElement(UserFormModal, { open: true, mode: "create", onClose() {}, onSubmit() {} }),
    ),
  );
  const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual(duplicates, []);
  assert.ok(ids.includes("users-role-filter"));
  assert.ok(ids.includes("users-role-select"));
  assert.ok(!ids.includes("role"));
});

import { createTranslator } from "next-intl";
import { localizeEligibilityMessage } from "../src/features/admin/applications/utils/eligibility-message";

const workflowT = (locale: "ar" | "en") =>
  createTranslator({
    locale,
    messages: locale === "ar" ? arMessages : enMessages,
    namespace: "admin.applicationWorkflow",
  }) as unknown as Parameters<typeof localizeEligibilityMessage>[1];

test("the program eligibility message is Arabic in the Arabic interface", () => {
  const t = workflowT("ar");
  assert.equal(localizeEligibilityMessage("Program 4: average below 80%", t), "البرنامج 4: المعدل أقل من 80%");
  assert.equal(
    localizeEligibilityMessage("Program 9: branch not accepted by this program", t),
    "البرنامج 9: الفرع غير مقبول في هذا البرنامج",
  );
  for (const english of [
    "Program 1: gender not accepted by this program",
    "Program 1: no admission threshold for this branch and gender",
    "Program 1: a secondary-school average is required",
  ]) {
    assert.doesNotMatch(localizeEligibilityMessage(english, t), /[A-Za-z]{3,}/);
  }
});

test("the English eligibility message keeps its exact text", () => {
  const t = workflowT("en");
  for (const message of [
    "Program 4: average below 80%",
    "Program 9: branch not accepted by this program",
    "Program 9: gender not accepted by this program",
    "Program 2: no admission threshold for this branch and gender",
    "Program 2: a secondary-school average is required",
  ]) {
    assert.equal(localizeEligibilityMessage(message, t), message);
  }
  assert.equal(localizeEligibilityMessage("Some other message", t), "Some other message");
});
