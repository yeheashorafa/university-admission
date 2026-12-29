import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { APP_TIME_ZONE } from "../src/lib/datetime";
import { AuthProvider, type CurrentAuthState } from "../src/hooks/use-current-auth";
import { userRoles } from "../src/constants/roles";
import { queryKeys } from "../src/constants/query-keys";
import { adaptBackendApplication } from "../src/lib/adapters/application-adapter";
import { StatusPage } from "../src/features/status/page";
import arMessages from "../src/messages/ar.json" with { type: "json" };

const studentAuth = {
  isHydrated: true,
  user: { id: 41, name: "طالب", role: userRoles.student, is_verified: true },
  token: "test-token",
  role: userRoles.student,
  isAuthenticated: true,
} as unknown as CurrentAuthState;

const at = (day: string) => `2026-03-${day}T09:00:00.000000Z`;
const entry = (old_status: string, new_status: string, day: string, changed_by: number, reason: string | null = null) =>
  ({ old_status, new_status, changed_by, reason, created_at: at(day) });

const detail = adaptBackendApplication({
  id: 1,
  application_number: "APP-1",
  status: "accepted",
  created_at: at("01"),
  status_history: [
    entry("draft", "submitted", "02", 41),
    entry("submitted", "under_review", "02", 41),
    entry("under_review", "forwarded_to_department_head", "05", 9137, "ai_forward_to_department_head; score=87; consent_version=1"),
    entry("forwarded_to_department_head", "accepted", "09", 9138, "استوفيت شروط البرنامج"),
  ],
});

function renderStatus(setup: (client: QueryClient) => void, applicationId?: string) {
  const client = new QueryClient();
  setup(client);
  const markup = renderToStaticMarkup(
    React.createElement(
      NextIntlClientProvider,
      { locale: "ar", timeZone: APP_TIME_ZONE, messages: arMessages },
      React.createElement(
        AppRouterContext.Provider,
        { value: {} as React.ContextType<typeof AppRouterContext> },
        React.createElement(
          SearchParamsContext.Provider,
          { value: new URLSearchParams() as never },
          React.createElement(
            AuthProvider,
            { value: studentAuth },
            React.createElement(QueryClientProvider, { client }, React.createElement(StatusPage, { applicationId })),
          ),
        ),
      ),
    ),
  );
  client.clear();
  // Only the history section: the progress steps above it name every status.
  return markup.slice(markup.indexOf(arMessages.studentStatusWorkflow.timelineTitle));
}

const date = (day: string) => new Date(at(day)).toLocaleString("ar", { timeZone: APP_TIME_ZONE });
const count = (markup: string, text: string) => markup.split(text).length - 1;
const { statuses, actors } = arMessages.admin.applicationWorkflow;

function assertRealHistory(history: string) {
  // Each event with its own status and date, and not the date the application was created.
  for (const day of ["02", "05", "09"]) assert.ok(history.includes(date(day)), `missing date of day ${day}`);
  assert.ok(!history.includes(date("01")), "the creation date is not an event");
  for (const status of [statuses.submitted, statuses.under_review, statuses.forwarded_to_department_head, statuses.accepted]) {
    assert.ok(history.includes(`>${status}<`), `missing status ${status}`);
  }
  // Only the submission is the student's; the rest is the university's, without naming anyone.
  assert.equal(count(history, `>${actors.student}<`), 1);
  assert.equal(count(history, ">الجامعة<"), 3);
  assert.ok(!history.includes(`${actors.student} - ${actors.student}`));
  assert.ok(!history.includes("9137") && !history.includes("9138"), "no user ids");
  assert.ok(history.includes("استوفيت شروط البرنامج"));
  // The AI trace the backend stores as a history reason is for staff.
  assert.ok(!history.includes("score=") && !history.includes("ai_forward"));
}

test("the tracking page of one application lists its real status history", () => {
  assertRealHistory(renderStatus((client) => client.setQueryData(queryKeys.student.applicationDetail("1"), detail), "1"));
});

test("the tracking page without an id takes the history from the shown application's details", () => {
  assertRealHistory(renderStatus((client) => {
    client.setQueryData(queryKeys.student.applications, [adaptBackendApplication({ id: 1, status: "accepted" })]);
    client.setQueryData(queryKeys.student.applicationDetail(1), detail);
  }));
});

test("the history shows a return reason in the student's words, not the server's composed sentence", () => {
  const returned = adaptBackendApplication({
    id: 1,
    status: "returned_for_revision",
    status_history: [entry("submitted", "returned_for_revision", "02", 9137, "Secondary school data to correct [average]: الشهادة تُظهر 87.5")],
  });
  const html = renderStatus((client) => client.setQueryData(queryKeys.student.applicationDetail("1"), returned), "1");
  assert.ok(html.includes("الشهادة تُظهر 87.5"));
  assert.ok(html.includes(arMessages.admin.secondaryRecordReview.returnFields.average));
  assert.ok(!html.includes("Secondary school data to correct"));
});
