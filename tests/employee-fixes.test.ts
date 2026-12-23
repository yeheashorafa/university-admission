import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { APP_TIME_ZONE } from "../src/lib/datetime";
import { AuthProvider, type CurrentAuthState } from "../src/hooks/use-current-auth";
import { userRoles } from "../src/constants/roles";
import { ApplicationEmployeeActions } from "../src/features/admin/applications/components/application-employee-actions";
import arMessages from "../src/messages/ar.json" with { type: "json" };

const employeeAuth: CurrentAuthState = {
  isHydrated: true,
  user: { id: 3, name: "Test Employee", role: userRoles.admissionEmployee },
  token: "test-token",
  role: userRoles.admissionEmployee,
  isAuthenticated: true,
};

function render(element: React.ReactElement) {
  return renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      React.createElement(
        NextIntlClientProvider,
        { locale: "ar", timeZone: APP_TIME_ZONE, messages: arMessages },
        React.createElement(AuthProvider, { value: employeeAuth }, element),
      ),
    ),
  );
}

test("a comment returned by the API shows the name of its author", () => {
  const markup = render(
    React.createElement(ApplicationEmployeeActions, {
      applicationId: 1,
      status: "under_review",
      comments: [{ id: 9, comment: "Saved note", user: { id: 4, name: "Another Employee" } }],
    }),
  );
  assert.ok(markup.includes("Saved note"));
  assert.ok(markup.includes("Another Employee"));
});
