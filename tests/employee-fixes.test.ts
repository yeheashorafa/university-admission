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
import { apiClient } from "../src/lib/api/client";
import { useEmployeeWorkflowMutations } from "../src/hooks/queries/use-admin-queries";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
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
        React.createElement(
          AppRouterContext.Provider,
          { value: {} as React.ContextType<typeof AppRouterContext> },
          React.createElement(AuthProvider, { value: employeeAuth }, element),
        ),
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

async function refetchTypesAfterAiCheck(statusReturnedByTheServer: string) {
  const queryClient = new QueryClient();
  const refetchTypes: unknown[] = [];
  queryClient.invalidateQueries = async (filters) => {
    refetchTypes.push(filters?.refetchType);
  };

  let mutations: ReturnType<typeof useEmployeeWorkflowMutations> | undefined;
  function Capture() {
    mutations = useEmployeeWorkflowMutations();
    return null;
  }
  renderToStaticMarkup(
    React.createElement(QueryClientProvider, { client: queryClient }, React.createElement(Capture)),
  );

  const originalAdapter = apiClient.defaults.adapter;
  apiClient.defaults.adapter = async (config) => ({
    data: { success: true, data: { id: 1, status: statusReturnedByTheServer } },
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  });
  try {
    await mutations!.verifyAiMutation.mutateAsync({ id: 1 });
  } finally {
    apiClient.defaults.adapter = originalAdapter;
  }

  return [...new Set(refetchTypes)];
}

test("an AI check that forwards the application does not ask for it again", async () => {
  assert.deepEqual(await refetchTypesAfterAiCheck("forwarded_to_department_head"), ["none"]);
});

test("an AI check that leaves the application with the employee refreshes it", async () => {
  assert.deepEqual(await refetchTypesAfterAiCheck("under_review"), ["active"]);
});
