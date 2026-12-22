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
