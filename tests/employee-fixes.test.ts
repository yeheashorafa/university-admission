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
import { StudentApplicationDocumentsTable } from "../src/features/admin/document-verification/components/student-application-documents-table";
import { EmployeeNotificationsPage } from "../src/features/admin/employee-notifications/page";
import { queryKeys } from "../src/constants/query-keys";
import { formatDateTime } from "../src/lib/utils/application-formatters";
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

function findByTitle(node: React.ReactNode, title: string): React.ReactElement<{ onClick: () => unknown }> | undefined {
  for (const child of Array.isArray(node) ? node : [node]) {
    if (!React.isValidElement<{ title?: string; children?: React.ReactNode; onClick: () => unknown }>(child)) continue;
    if (child.props.title === title) return child;
    const found = findByTitle(child.props.children, title);
    if (found) return found;
  }
}

test("the eye button opens the document with a freshly signed link on every click", async () => {
  let tree: React.ReactNode;
  function Capture() {
    tree = StudentApplicationDocumentsTable({
      applicationNo: "APP-1",
      studentName: "Test Student",
      documents: [{ id: 77, status: "pending" }],
    });
    return null;
  }
  render(React.createElement(Capture));

  const requested: string[] = [];
  const originalAdapter = apiClient.defaults.adapter;
  apiClient.defaults.adapter = async (config) => {
    requested.push(config.url ?? "");
    return {
      data: { success: true, data: { download_url: `https://files.test/signed-${requested.length}` } },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    };
  };
  const tabs: { location: { href: string }; opener: unknown; close(): void }[] = [];
  const originalWindow = globalThis.window;
  const originalStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null } as unknown as Storage;
  globalThis.window = {
    location: { pathname: "/ar/admin" },
    open: () => {
      const tab = { location: { href: "" }, opener: {}, close() {} };
      tabs.push(tab);
      return tab;
    },
  } as unknown as typeof window;

  try {
    const eye = findByTitle(tree, arMessages.admin.documentVerification.studentApplicationDocumentsTable.button2);
    assert.ok(eye);
    for (let click = 0; click < 2; click++) {
      eye.props.onClick();
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  } finally {
    globalThis.window = originalWindow;
    globalThis.localStorage = originalStorage;
    apiClient.defaults.adapter = originalAdapter;
  }

  assert.equal(requested.length, 2);
  assert.match(requested[0], /documents\/77/);
  assert.deepEqual(tabs.map((tab) => tab.location.href), ["https://files.test/signed-1", "https://files.test/signed-2"]);
});

function findByTestId(node: React.ReactNode, testId: string): React.ReactElement<{ onClick: () => unknown; disabled?: boolean }> | undefined {
  for (const child of Array.isArray(node) ? node : [node]) {
    if (!React.isValidElement<{ "data-testid"?: string; children?: React.ReactNode; onClick: () => unknown }>(child)) continue;
    if (child.props["data-testid"] === testId) return child;
    const found = findByTestId(child.props.children, testId);
    if (found) return found;
  }
}

function renderNotificationsPage(readAt: string | null) {
  const queryClient = new QueryClient();
  queryClient.setQueryData(queryKeys.employee.notifications, [{ id: 1, type: "staff", message: "note", read_at: readAt }]);
  let tree: React.ReactNode;
  function Capture() {
    tree = EmployeeNotificationsPage();
    return null;
  }
  renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(
        NextIntlClientProvider,
        { locale: "ar", timeZone: APP_TIME_ZONE, messages: arMessages },
        React.createElement(AuthProvider, { value: employeeAuth }, React.createElement(Capture)),
      ),
    ),
  );
  return findByTestId(tree, "mark-all-read");
}

test("the employee notifications page marks every notification as read", async () => {
  const button = renderNotificationsPage(null);
  assert.ok(button);
  assert.equal(button.props.disabled, false);

  const requested: string[] = [];
  const originalAdapter = apiClient.defaults.adapter;
  apiClient.defaults.adapter = async (config) => {
    requested.push(`${config.method} ${config.url}`);
    return { data: { success: true }, status: 200, statusText: "OK", headers: {}, config };
  };
  try {
    // The success dialog needs a real page; only the request is under test.
    Promise.resolve(button.props.onClick()).catch(() => {});
    await new Promise((resolve) => setTimeout(resolve, 20));
  } finally {
    apiClient.defaults.adapter = originalAdapter;
  }
  assert.deepEqual(requested, ["patch /admission_employee/notifications/read-all"]);
});

test("the mark-all button is disabled when nothing is unread", () => {
  assert.equal(renderNotificationsPage("2026-12-23T10:00:00Z")?.props.disabled, true);
});

test("the documents table shows the document status in Arabic", () => {
  const markup = render(
    React.createElement(StudentApplicationDocumentsTable, {
      applicationNo: "APP-1",
      studentName: "Test Student",
      documents: [
        { id: 1, status: "pending" },
        { id: 2, status: "verified" },
        { id: 3, status: "rejected" },
        { id: 4, status: "something_new" },
      ],
    }),
  );
  const labels = arMessages.admin.applicationDetails.documentsSection.statuses;
  for (const status of ["pending", "verified", "rejected", "unknown"] as const) {
    assert.ok(markup.includes(`>${labels[status]}<`), status);
  }
  assert.doesNotMatch(markup, />(pending|verified|rejected|something_new)</);
});

test("the documents table shows the upload date and no made-up file name", () => {
  const queryClient = new QueryClient();
  // The verification queue sends neither field; the date comes from the application details.
  queryClient.setQueryData(queryKeys.admin.applicationDetails("54"), {
    id: 54,
    uploaded_documents: [{ id: 1, created_at: "2026-12-20T10:00:00Z" }],
  });
  const markup = renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(
        NextIntlClientProvider,
        { locale: "ar", timeZone: APP_TIME_ZONE, messages: arMessages },
        React.createElement(
          AuthProvider,
          { value: employeeAuth },
          React.createElement(StudentApplicationDocumentsTable, {
            applicationId: "54",
            applicationNo: "APP-54",
            studentName: "Test Student",
            documents: [{ id: 1, status: "pending" }],
          }),
        ),
      ),
    ),
  );
  assert.ok(markup.includes(formatDateTime("2026-12-20T10:00:00Z", "ar")));
  assert.ok(!markup.includes("document.pdf"));
});

test("the documents table shows the original file name, and a dash for older documents", () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(queryKeys.admin.applicationDetails("54"), {
    id: 54,
    uploaded_documents: [
      { id: 1, created_at: "2026-12-20T10:00:00Z", original_name: "كشف العلامات.pdf" },
      { id: 2, created_at: "2026-12-20T10:00:00Z", original_name: null },
    ],
  });
  const markup = renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(
        NextIntlClientProvider,
        { locale: "ar", timeZone: APP_TIME_ZONE, messages: arMessages },
        React.createElement(
          AuthProvider,
          { value: employeeAuth },
          React.createElement(StudentApplicationDocumentsTable, {
            applicationId: "54",
            applicationNo: "APP-54",
            studentName: "Test Student",
            documents: [
              { id: 1, status: "pending" },
              { id: 2, status: "pending" },
            ],
          }),
        ),
      ),
    ),
  );
  const rows = markup.split("<tbody")[1].split("<tr").slice(1);
  const nameCell = (row: string) => row.split("</td>")[1].replace(/<[^>]+>/g, "");
  assert.ok(markup.includes(`>${arMessages.admin.applicationDetails.documentsSection.fileName}</th>`));
  assert.equal(nameCell(rows[0]), "كشف العلامات.pdf");
  assert.equal(nameCell(rows[1]), "—");
});
