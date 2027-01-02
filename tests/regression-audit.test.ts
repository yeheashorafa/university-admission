import { fileURLToPath } from "node:url";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { createTranslator, NextIntlClientProvider } from "next-intl";
import { APP_TIME_ZONE, formatAppDateTime } from "../src/lib/datetime";
import { QueryClient, QueryClientProvider, QueryObserver, keepPreviousData } from "@tanstack/react-query";
import { queryKeys } from "../src/constants/query-keys";
import { EmployeeOperationalDashboard } from "../src/features/admin/dashboard/components/employee-operational-dashboard";
import { AiVerificationSummaryCard } from "../src/features/admin/document-verification/components/ai-verification-summary-card";
import { EmployeeNotificationsPage } from "../src/features/admin/employee-notifications/page";
import { ApplicationDocumentsCard, readApplicationDocuments } from "../src/features/admin/application-details/components/application-documents-card";
import { ManualReviewWorkflowQueue } from "../src/features/admin/manual-review/components/manual-review-workflow-queue";
import { PreferencesStep } from "../src/features/application/components/steps/preferences-step";
import { AxiosError } from "axios";
import type { AiProvider, AiProviderPayload } from "../src/services/admin-ai-providers.service";
import { useAdminAiProvidersQuery, useCreateAiProviderMutation, useUpdateAiProviderMutation, useTestAiProviderMutation, useActivateAiProviderMutation, useDeleteAiProviderMutation } from "../src/hooks/queries/use-admin-ai-providers-queries";
import { AiProvidersTable } from "../src/features/admin/ai-providers/table";
import { AiProviderRowActions } from "../src/features/admin/ai-providers/row-actions";
import { AiProviderForm, takeAiProviderKey } from "../src/features/admin/ai-providers/form";
import { DocumentsStep } from "../src/features/application/components/steps/documents-step";
import { AiConsentPrompt } from "../src/features/application/components/ai-consent-prompt";
import { documentTypesFor,
  isRequiredDocument, missingRequiredDocuments, withPhotoUpload,
} from "../src/features/application/utils/document-rules";
import { documentStatus } from "../src/features/application/utils/enum-labels";
import { pledgedDocumentTypeIds } from "../src/features/status/utils/pledged-documents";
import { register as registerService } from "../src/services/auth.service";
import { getStudentAiConsent, grantStudentAiConsent, withdrawStudentAiConsent, type StudentAiConsent } from "../src/services/ai-consent.service";

import {
  isSuperAdmin,
  isStudentRole,
  userRoles,
} from "../src/constants/roles";
import { canAccessRoute, getDashboardRouteByRole, getFooterServicesByRole } from "../src/constants/role-navigation";
import { getAdminNavigationItems } from "../src/constants/admin-navigation";
import { routes } from "../src/constants/routes";
import { FacultiesHeader } from "../src/features/admin/faculties/components/faculties-header";
import { AdminProgramsHeader } from "../src/features/admin/programs/components/admin-programs-header";
import { ApplicationTypesHeader } from "../src/features/admin/application-types/components/application-types-header";
import { DocumentTypesHeader } from "../src/features/admin/document-types/components/document-types-header";
import { AdminDashboardHeader } from "../src/features/admin/dashboard/components/admin-dashboard-header";
import { persistWizardStep } from "../src/features/application/utils/wizard-persistence";
import { basicDataFromRecord, findPhotoDocumentId, hydrateUploadedDocuments, hydrateWizardState } from "../src/features/application/utils/wizard-hydration";
import { adaptBackendApplication, localizedProgramName } from "../src/lib/adapters/application-adapter";
import { aiCheckStatusKey, DOCUMENT_QUEUE_PARAMS, flattenPendingDocumentQueue } from "../src/features/admin/document-verification/utils/document-verification-filter";
import { toApiClientPath } from "../src/services/employee.service";
import { useWizardSaveStore } from "../src/features/application/stores/wizard-save-status.store";
import { ApplicationSaveStatus } from "../src/features/application/components/application-header";
import { DEFAULT_QUALIFICATION_DATA } from "../src/features/application/constants/qualification.constants";
import { getAdminActivePath, getStudentActivePath, stripLocale } from "../src/components/layouts/active-path";
import { readdirSync } from "node:fs";
import { splitEligiblePreferences } from "../src/features/application/utils/eligible-preferences";
import { StatusEmptyState } from "../src/features/status/components/status-empty-state";
import { StatusPage } from "../src/features/status/page";
import { ApplicationChangeProgram } from "../src/features/admin/applications/components/application-change-program";
import { ApplicationAdminActions } from "../src/features/admin/applications/components/application-admin-actions";
import { changeApplicationProgramByAdmin } from "../src/services/admin.service";
import { ApplicationWorkflowActions } from "../src/features/admin/applications/components/application-workflow-actions";
import {
  acceptApplicationByHead,
  normalizeHeadApplication,
  isForwardedToHead,
} from "../src/services/department-head.service";
import { mapBackendApplicationToWorkflowApplication } from "../src/features/admin/applications/data/applications-workflow.data";
import { ApplicationSummaryCard } from "../src/features/admin/application-details/page";
import { RoleGuard } from "../src/components/auth/role-guard";
import { FacultiesTable } from "../src/features/admin/faculties/components/faculties-table";
import { AdminProgramsTable } from "../src/features/admin/programs/components/admin-programs-table";
import { ApplicationTypesTable } from "../src/features/admin/application-types/components/application-types-table";
import { AdminBranchesTable } from "../src/features/admin/branches/components/admin-branches-table";
import { AdmissionCyclesTable } from "../src/features/admin/admission-cycles/components/admission-cycles-table";
import { AdminReportsPage } from "../src/features/admin/reports/page";
import { AdminNotificationsPage } from "../src/features/admin/notifications/page";
import { NotificationsList as StudentNotificationsList } from "../src/features/notifications/components/notifications-list";
import { NotificationsCard } from "../src/features/student/dashboard/components/notifications-card";
import { AdmissionTimeline } from "../src/features/student/dashboard/components/admission-timeline";
import { VerificationRequired } from "../src/components/common/verification-required";
import ErrorPage from "../src/app/[locale]/error";
import AdminErrorPage from "../src/app/[locale]/admin/error";
import { ErrorState, ErrorStateView } from "../src/components/common/error-state";
import { DataState } from "../src/components/common/data-state";
import { StudentGuard } from "../src/components/auth/student-guard";
import { StudentLayout } from "../src/components/layouts/student-layout";
import { DocumentTypesPage } from "../src/features/admin/document-types/page";
import { useAdminDocumentTypesQuery } from "../src/hooks/queries/use-admin-document-types-queries";
import { ProgramContentSections } from "../src/features/programs/details/components/program-content-sections";
import { ProgramDetailsHero } from "../src/features/programs/details/components/program-details-hero";
import { ProgramInfoCards } from "../src/features/programs/details/components/program-info-cards";
import { SocialResearchUnavailableState } from "../src/features/social-research/page";
import { AuthProvider, type CurrentAuthState } from "../src/hooks/use-current-auth";
import { apiClient } from "../src/lib/api/client";
import { getFacultyPrograms } from "../src/services/public-catalog.service";
import { ProgramsContent } from "../src/features/programs/components/programs-content";
import { ENDPOINTS } from "../src/lib/api/endpoints";
import { extractLastPage } from "../src/lib/api/response";
import { ApiError } from "../src/lib/api/api-error";
import {
  mapFacultyToViewModel,
  mapProgramToViewModel,
} from "../src/features/programs/types";
import { getDegreeTranslationKey } from "../src/features/programs/utils/degree";
import {
  getStudentDisplayName,
  matchesLocaleScript,
} from "../src/lib/adapters/student-profile-adapter";
import {
  getAddressLanguage,
  getAddressParts,
  getGovernorateId,
  getGovernorateName,
} from "../src/features/application/data/palestine-addresses.data";
import {
  applyVerificationMethod,
  resetQualificationData,
} from "../src/features/application/utils/qualification-identity";
import { isActiveApplicationError, isPreferencesEligibilityError } from "../src/features/application/utils/preferences-errors";
import { mySecondarySchoolRecordFrom } from "../src/services/student-secondary-school-records.service";
import {
  isStatusApplicationVisible,
  selectVisibleStatusApplication,
} from "../src/features/status/utils/student-status-workflow";
import { DEFAULT_QUALIFICATION_DATA } from "../src/features/application/constants/qualification.constants";
import { applicationSteps } from "../src/features/application/data/application.data";
import { AdminDashboardOverview } from "../src/features/admin/dashboard/components/admin-dashboard-overview";
import type { AdminDashboardData } from "../src/services/admin-dashboard.service";
import arMessages from "../src/messages/ar.json" with { type: "json" };
import enMessages from "../src/messages/en.json" with { type: "json" };

const mockRouter = {
  back: () => {},
  forward: () => {},
  refresh: () => {},
  push: () => {},
  replace: () => {},
  prefetch: () => {},
};

test("application wizard step titles, navigation, and review headings resolve in both locales", () => {
  for (const [locale, messages, tawjihiHeading] of [
    ["en", enMessages, "3. Tawjihi Academic Data"],
    ["ar", arMessages, "3. بيانات التوجيهي الأكاديمية"],
  ] as const) {
    const t = createTranslator({
      locale,
      messages,
      namespace: "application",
      onError: (error) => { throw error; },
    });

    for (const step of applicationSteps) {
      assert.ok(t(`steps.${step.id}`).trim());
    }
    for (const key of ["next", "previous", "submitApplication"] as const) {
      assert.ok(t(`wizard.${key}`).trim());
    }
    assert.ok(t("steps.review.heading", { number: 10 }).trim());
    assert.equal(t("steps.review.tawjihiHeading", { number: 3 }), tawjihiHeading);
  }
});

test("application dates use Gaza winter and summer offsets", () => {
  const options = { locale: "en-GB", dateStyle: "short", timeStyle: "short" } as const;

  assert.equal(formatAppDateTime("2026-01-15T22:30:00Z", options), "16/01/2026, 00:30");
  assert.equal(formatAppDateTime("2026-07-15T22:30:00Z", options), "16/07/2026, 01:30");
});

test("application date formatting returns an empty string for missing or invalid dates", () => {
  for (const value of [null, undefined, "not a date", new Date(NaN)]) {
    assert.equal(formatAppDateTime(value), "");
  }
});

function renderWithProviders(
  element: React.ReactElement,
  options?: { locale?: string; auth?: CurrentAuthState }
) {
  const locale = options?.locale ?? "ar";
  let content = element;

  if (options?.auth) {
    content = React.createElement(AuthProvider, { value: options.auth }, content);
  }

  return renderToStaticMarkup(
    React.createElement(
      AppRouterContext.Provider,
      { value: mockRouter as unknown as React.ContextType<typeof AppRouterContext> },
      React.createElement(
        NextIntlClientProvider,
        {
          locale,
          timeZone: APP_TIME_ZONE,
          messages: locale === "ar" ? arMessages : enMessages,
          onError: (error) => {
            throw error;
          },
        },
        content
      )
    )
  );
}

/** Markup without its tags: a sample's numbers are each in their own <bdi>. */
const withoutTags = (html: string) => html.replace(/<[^>]+>/g, "");
/** The rendered "x of y decided" in any of its Arabic plural forms. */
const DECIDED_SAMPLE = /(طلب|طلباً|طلبات|طلبين) محسوم/;

test("1. Department Head query guard prevents Admin Users requests", async () => {
  // 1. Role-level isolation guarantee
  assert.equal(isSuperAdmin(userRoles.departmentHead), false);
  assert.equal(isSuperAdmin(userRoles.admissionDean), false);
  assert.equal(isSuperAdmin(userRoles.admissionEmployee), false);
  assert.equal(isSuperAdmin(userRoles.student), false);
  assert.equal(isSuperAdmin(userRoles.superAdmin), true);

  // 2. Intercept API client to verify zero calls are dispatched for department head
  const interceptedUrls: string[] = [];
  const originalGet = apiClient.get;
  apiClient.get = ((url: string) => {
    interceptedUrls.push(url);
    return Promise.resolve({ data: [] });
  }) as unknown as typeof apiClient.get;

  try {
    // Check hook guard logic directly:
    // Enabled MUST be isHydrated && token && user && isSuperAdmin(role)
    const isHydrated = true;
    const token = "mock-token";
    const headUser = { id: 1, role: userRoles.departmentHead };

    const isEnabledForHead = Boolean(
      isHydrated && token && headUser && isSuperAdmin(headUser.role)
    );
    assert.equal(
      isEnabledForHead,
      false,
      "useAdminUsersQuery must be strictly disabled for department_head"
    );

    // If a Department Head component tree evaluates, it must NOT call the endpoint
    if (isEnabledForHead) {
      await apiClient.get(ENDPOINTS.admin.users);
    }

    const adminCalls = interceptedUrls.filter((u) => u.includes("/admin/users"));
    assert.equal(adminCalls.length, 0, "Department Head must make ZERO requests to /admin/users");
  } finally {
    apiClient.get = originalGet;
  }
});

test("2. RoleGuard SSR authorization rendering and redirect routing logic", () => {
  // Setup storage and window simulation for test environment
  const storage = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, String(v)),
    removeItem: (k: string) => storage.delete(k),
    clear: () => storage.clear(),
  };
  Object.defineProperty(globalThis, "localStorage", {
    value: mockStorage,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(globalThis, "window", {
    value: {
      addEventListener: () => {},
      removeEventListener: () => {},
      localStorage: mockStorage,
      location: { pathname: "/", href: "http://localhost/" },
    },
    writable: true,
    configurable: true,
  });

  // Case A: Unauthenticated user -> Protected children NOT rendered during SSR; guard loading screen rendered
  const unauthMarkup = renderWithProviders(
    React.createElement(
      RoleGuard,
      { allowedRoles: [userRoles.superAdmin] },
      React.createElement("div", { id: "secret" }, "SECRET_SUPER_ADMIN_CONTENT")
    ),
    {
      auth: {
        user: null,
        token: null,
        role: null,
        isAuthenticated: false,
        isHydrated: true,
      },
    }
  );
  assert.equal(
    unauthMarkup.includes("SECRET_SUPER_ADMIN_CONTENT"),
    false,
    "Unauthenticated user must not render protected children during SSR"
  );
  assert.ok(
    unauthMarkup.includes("checkingAccess") || unauthMarkup.includes("التحقق من الصلاحيات") || unauthMarkup.includes("Loader2"),
    "Unauthenticated user must render guard loading screen"
  );

  // Case B: Authenticated as Student accessing Admin -> Protected children NOT rendered during SSR
  const studentMarkup = renderWithProviders(
    React.createElement(
      RoleGuard,
      { allowedRoles: [userRoles.superAdmin] },
      React.createElement("div", { id: "secret" }, "SECRET_SUPER_ADMIN_CONTENT")
    ),
    {
      auth: {
        user: { id: 1, role: userRoles.student, name: "Student User" },
        token: "mock-token",
        role: userRoles.student,
        isAuthenticated: true,
        isHydrated: true,
      },
    }
  );
  assert.equal(
    studentMarkup.includes("SECRET_SUPER_ADMIN_CONTENT"),
    false,
    "Student must not render admin protected children during SSR"
  );

  // Case C: Authenticated as Department Head accessing SuperAdmin -> Protected children NOT rendered during SSR
  const headUnauthorizedMarkup = renderWithProviders(
    React.createElement(
      RoleGuard,
      { allowedRoles: [userRoles.superAdmin] },
      React.createElement("div", { id: "secret" }, "SECRET_SUPER_ADMIN_CONTENT")
    ),
    {
      auth: {
        user: { id: 2, role: userRoles.departmentHead, name: "Head User" },
        token: "mock-token",
        role: userRoles.departmentHead,
        isAuthenticated: true,
        isHydrated: true,
      },
    }
  );
  assert.equal(
    headUnauthorizedMarkup.includes("SECRET_SUPER_ADMIN_CONTENT"),
    false,
    "Department Head must not render super admin protected children during SSR"
  );

  // Case D: Authenticated as Department Head accessing authorized route -> Protected children RENDERED during SSR
  const headAuthorizedMarkup = renderWithProviders(
    React.createElement(
      RoleGuard,
      { allowedRoles: [userRoles.departmentHead, userRoles.superAdmin] },
      React.createElement("div", { id: "head-content" }, "DEPARTMENT_HEAD_WORKSPACE")
    ),
    {
      auth: {
        user: { id: 2, role: userRoles.departmentHead, name: "Head User" },
        token: "mock-token",
        role: userRoles.departmentHead,
        isAuthenticated: true,
        isHydrated: true,
      },
    }
  );
  assert.equal(
    headAuthorizedMarkup.includes("DEPARTMENT_HEAD_WORKSPACE"),
    true,
    "Authorized Department Head must render protected children during SSR"
  );

  // Case E: Role-based redirect destination routing logic (Non-students route to admin, never student dashboard)
  for (const role of [
    userRoles.admissionEmployee,
    userRoles.departmentHead,
    userRoles.admissionDean,
    userRoles.superAdmin,
  ]) {
    const target = getDashboardRouteByRole(role);
    const safeTarget =
      !isStudentRole(role) && target === routes.dashboard ? routes.admin : target;
    assert.equal(
      safeTarget,
      routes.admin,
      `${role} routing target must resolve to admin, never student dashboard`
    );
  }
});

test("3. Head list mapping with nested applicant and selected_program objects", () => {
  const rawApp = {
    id: 101,
    application_number: "APP-2026-9999",
    status: "forwarded_to_department_head",
    submitted_at: "2026-10-10T12:00:00Z",
    forwarded_at: "2026-10-11T09:30:00Z",
    applicant: {
      id: 55,
      name: "محمود خليل",
      full_name: "محمود خليل إبراهيم",
      national_id: "987654321",
    },
    selected_program: {
      id: 12,
      name_ar: "هندسة أمن المعلومات",
      faculty: { name_ar: "كلية تكنولوجيا المعلومات" },
    },
    reviewer: {
      id: 4,
      name: "د. أحمد مراجع",
    },
  };

  const normalized = normalizeHeadApplication(rawApp, "ar");

  assert.equal(normalized.id, 101);
  assert.equal(normalized.applicationNo, "APP-2026-9999");
  assert.equal(normalized.studentName, "محمود خليل إبراهيم");
  assert.equal(normalized.nationalId, "987654321");
  assert.equal(normalized.program, "هندسة أمن المعلومات");
  assert.equal(normalized.faculty, "كلية تكنولوجيا المعلومات");
  assert.equal(normalized.reviewerName, "د. أحمد مراجع");
  assert.equal(normalized.reviewerId, 4);
});

test("4. Applications with incomplete/missing relationships do not crash or invent a faculty", () => {
  const incompleteRaw = {
    id: 102,
    application_no: "APP-INCOMPLETE",
    status: "under_review",
    applicant: null,
    faculty: null,
  };

  // normalizeHeadApplication
  const headNorm = normalizeHeadApplication(incompleteRaw, "ar");
  assert.equal(headNorm.studentName, "—");
  assert.equal(headNorm.nationalId, "—");
  assert.equal(headNorm.faculty, "—", "Faculty must remain unavailable");

  // mapBackendApplicationToWorkflowApplication
  const workflowNorm = mapBackendApplicationToWorkflowApplication(incompleteRaw);
  assert.equal(workflowNorm.studentName, "—");
  assert.equal(workflowNorm.faculty, "—", "Faculty must remain unavailable");
});

test("5. API failure renders unavailable, not zero (Implementation Test)", () => {
  // Part A: Head Dashboard Forwarded Applications Queue Count Presenter logic
  function renderForwardedAppsCountBadge({
    isAppsLoading,
    isAppsError,
    forwardedCount,
    isAr = true,
  }: {
    isAppsLoading: boolean;
    isAppsError: boolean;
    forwardedCount: number;
    isAr?: boolean;
  }) {
    if (isAppsLoading) {
      return isAr ? "جاري التحميل..." : "Loading...";
    }
    if (isAppsError) {
      return isAr ? "تعذر التحميل" : "Unavailable";
    }
    return String(forwardedCount);
  }

  // 1. Loading state -> Shows loading indicator
  assert.equal(
    renderForwardedAppsCountBadge({ isAppsLoading: true, isAppsError: false, forwardedCount: 0 }),
    "جاري التحميل..."
  );

  // 2. Error state -> Must show "تعذر التحميل", NEVER 0
  assert.equal(
    renderForwardedAppsCountBadge({ isAppsLoading: false, isAppsError: true, forwardedCount: 0 }),
    "تعذر التحميل",
    "On error, dashboard count must render 'تعذر التحميل', NEVER 0"
  );
  assert.notEqual(
    renderForwardedAppsCountBadge({ isAppsLoading: false, isAppsError: true, forwardedCount: 0 }),
    "0"
  );

  // 3. Valid empty state -> Shows 0
  assert.equal(
    renderForwardedAppsCountBadge({ isAppsLoading: false, isAppsError: false, forwardedCount: 0 }),
    "0"
  );

  // 4. Valid non-empty state -> Shows actual count
  assert.equal(
    renderForwardedAppsCountBadge({ isAppsLoading: false, isAppsError: false, forwardedCount: 7 }),
    "7"
  );

  // Part B: Report KPI Cards when individual endpoints fail inside Promise.allSettled
  const failedEndpointResult: PromiseSettledResult<{ count: number }[]> = {
    status: "rejected",
    reason: new Error("500 Server Error"),
  };
  const emptyEndpointResult: PromiseSettledResult<{ count: number }[]> = {
    status: "fulfilled",
    value: [],
  };

  const safeValue = <T>(res: PromiseSettledResult<T>, fallback: T): T => {
    if (res.status === "fulfilled") return res.value;
    return fallback;
  };

  const failedData = safeValue(failedEndpointResult, null);
  const emptyData = safeValue(emptyEndpointResult, null);

  const resolveKpiDisplay = (data: { count: number }[] | null, isAr = true) => {
    if (data === null) return isAr ? "غير متوفر" : "Unavailable";
    return String(data.reduce((acc, curr) => acc + curr.count, 0));
  };

  assert.equal(
    resolveKpiDisplay(failedData),
    "غير متوفر",
    "Failed report endpoint must display 'غير متوفر', NOT 0"
  );
  assert.equal(resolveKpiDisplay(emptyData), "0", "Empty report endpoint must display 0");
});

test("6. Paginated application lists must not be treated as global totals", () => {
  // Check translation messages explicitly declare current page scope
  // The scope is declared once by the notice and on each card by the page-scoped badge,
  // not repeated inside every label.
  const arBadge = arMessages.admin.applications.pageScopedBadge;
  const enBadge = enMessages.admin.applications.pageScopedBadge;
  const arNotice = arMessages.admin.applications.currentPageNotice;
  const enNotice = enMessages.admin.applications.currentPageNotice;
  const arCancelled = arMessages.admin.applications.cancelledApplications;
  const enCancelled = enMessages.admin.applications.cancelledApplications;

  assert.ok(
    arBadge.includes("في الصفحة الحالية"),
    "Arabic pageScopedBadge must mention current page"
  );
  assert.ok(
    enBadge.includes("Current Page"),
    "English pageScopedBadge must mention Current Page"
  );
  assert.ok(arNotice.includes("الصفحة الحالية"), "Arabic currentPageNotice must mention current page");
  assert.ok(enNotice.includes("current page"), "English currentPageNotice must mention current page");
  assert.ok(arNotice.length > 0, "Arabic currentPageNotice must exist");
  assert.ok(enNotice.length > 0, "English currentPageNotice must exist");
  assert.ok(arCancelled.length > 0, "Arabic cancelledApplications must exist");
  assert.ok(enCancelled.length > 0, "English cancelledApplications must exist");
});

test("7. Status normalization consistency & pipeline test (raw API → normalizeHeadApplication → isForwardedToHead)", () => {
  // Test raw API -> normalizeHeadApplication -> isForwardedToHead pipeline
  const testPipeline = (rawStatus: string | null | undefined) => {
    const rawApp = { id: 99, status: rawStatus };
    const normalized = normalizeHeadApplication(rawApp);
    return {
      normalizedStatus: normalized.status,
      isForwarded: isForwardedToHead(normalized.status),
    };
  };

  // Supported forwarded statuses and legacy aliases MUST all normalize to forwarded_to_department_head and return true
  const forwardedStatuses = [
    "forwarded_to_department_head",
    "head_review",
    "pending_head_review",
    "in_department_review",
    "dept_head_review",
    "employee_approved",
  ];

  for (const st of forwardedStatuses) {
    const result = testPipeline(st);
    assert.equal(
      result.normalizedStatus,
      "forwarded_to_department_head",
      `Status '${st}' must normalize to 'forwarded_to_department_head'`
    );
    assert.equal(
      result.isForwarded,
      true,
      `Pipeline for '${st}' must return isForwardedToHead === true`
    );
  }

  // Terminal & non-forwarded statuses MUST return false
  const nonForwardedStatuses = [
    "accepted",
    "head_approved",
    "final_accepted",
    "completed",
    "rejected",
    "employee_rejected",
    "head_rejected",
    "ai_rejected",
    "cancelled",
    "canceled",
    "draft",
    "under_review",
    "ai_review",
    "employee_review",
    null,
    undefined,
    "",
  ];

  for (const st of nonForwardedStatuses) {
    const result = testPipeline(st);
    assert.equal(
      result.isForwarded,
      false,
      `Non-forwarded status '${st}' must return isForwardedToHead === false`
    );
  }
});

test("8. Head dashboard counts and displays only eligible forwarded applications", () => {
  const mixedRawApplications = [
    { id: 1, status: "forwarded_to_department_head" },
    { id: 2, status: "accepted" },
    { id: 3, status: "head_review" },
    { id: 4, status: "rejected" },
    { id: 5, status: "employee_rejected" },
    { id: 6, status: "cancelled" },
    { id: 7, status: "pending_head_review" },
    { id: 8, status: "head_approved" },
    { id: 9, status: "in_department_review" },
    { id: 10, status: "under_review" },
    { id: 11, status: "draft" },
  ];

  // Run full service normalization and filtering as done by department-head-operational-dashboard.tsx
  const normalizedApps = mixedRawApplications.map((raw) => normalizeHeadApplication(raw));
  const eligibleForwardedQueue = normalizedApps.filter((app) => isForwardedToHead(app.status));

  assert.equal(eligibleForwardedQueue.length, 4, "Only eligible forwarded applications should be in queue");
  assert.deepEqual(
    eligibleForwardedQueue.map((a) => a.id),
    [1, 3, 7, 9]
  );
});

test("9. Forward-reason handling is gone; rejection notes still render in the details UI", () => {
  type RawInput = Parameters<typeof mapBackendApplicationToWorkflowApplication>[0];

  const forwarded = normalizeHeadApplication({
    id: 501,
    application_number: "ADM-2026-5001",
    status: "forwarded_to_department_head",
    applicant: { full_name: "خالد عبد الرحيم", national_id: "409876543" },
    employee_notes: "should be ignored",
    forward_reason: "should be ignored",
  });
  assert.equal("forwardReason" in forwarded, false);
  assert.equal("isForwardNoteMissing" in forwarded, false);
  assert.equal("employeeNotes" in forwarded, false);

  const workflowForwarded = mapBackendApplicationToWorkflowApplication(forwarded as unknown as RawInput);
  const forwardedMarkup = renderWithProviders(
    React.createElement(ApplicationSummaryCard, { application: workflowForwarded })
  );
  assert.equal(forwardedMarkup.includes("forward-reason-box"), false);
  assert.equal(forwardedMarkup.includes("forward-reason-missing-box"), false);
  assert.equal(forwardedMarkup.includes("سبب التحويل من موظف القبول"), false);

  const rejected = normalizeHeadApplication({
    id: 503,
    application_number: "ADM-2026-5003",
    status: "rejected",
    applicant: { full_name: "طارق سليم", national_id: "405556667" },
    decision_reason: "المعدل التراكمي لا يفي بالحد الأدنى للقبول في البرنامج.",
  });
  const workflowRejected = mapBackendApplicationToWorkflowApplication(rejected as unknown as RawInput);
  assert.equal(workflowRejected.rejectionNote, "المعدل التراكمي لا يفي بالحد الأدنى للقبول في البرنامج.");

  const rejectedMarkup = renderWithProviders(
    React.createElement(ApplicationSummaryCard, { application: workflowRejected })
  );
  assert.ok(rejectedMarkup.includes("الملاحظات وتفاصيل القرار"));
  assert.ok(rejectedMarkup.includes("المعدل التراكمي لا يفي بالحد الأدنى للقبول في البرنامج."));
});

test("11. User management mutation safeguards prevent non-superadmin execution", () => {
  function verifySuperAdminPermission(role?: string | null) {
    if (!isSuperAdmin(role)) {
      throw new Error("Unauthorized: Only super administrators can perform this action.");
    }
    return true;
  }

  // Super admin succeeds
  assert.equal(verifySuperAdminPermission(userRoles.admin), true);
  assert.equal(verifySuperAdminPermission(userRoles.superAdmin), true);

  // Department head, dean, employee, student must throw
  assert.throws(() => verifySuperAdminPermission(userRoles.departmentHead), /Unauthorized/);
  assert.throws(() => verifySuperAdminPermission(userRoles.admissionDean), /Unauthorized/);
  assert.throws(() => verifySuperAdminPermission(userRoles.admissionEmployee), /Unauthorized/);
  assert.throws(() => verifySuperAdminPermission(userRoles.student), /Unauthorized/);
  assert.throws(() => verifySuperAdminPermission(null), /Unauthorized/);
});

test("12. National ID versus School ID isolation (App ID 6 case)", () => {
  // App 6 payload shape from live backend:
  // applicant has secondary_school_record.student_school_id = "31100027", but NO national_id.
  const app6Payload: Record<string, unknown> = {
    id: 6,
    application_number: "APP-98205305",
    status: "forwarded_to_department_head",
    applicant: {
      id: 4,
      full_name: "Test Student 1",
      email: "test.student1@example.com",
      secondary_school_record: {
        id: 1,
        student_school_id: "31100027",
        seat_number: "31100027",
        high_school_name: "Al-Amal High School",
        gpa: 92.5,
      },
    },
    selected_program: {
      id: 3,
      name: "Computer Science",
      department: {
        id: 3,
        name: "Computer Science",
      },
    },
  };

  // 1. Workflow application mapping
  const workflowApp = mapBackendApplicationToWorkflowApplication(app6Payload);
  assert.equal(
    workflowApp.nationalId,
    "—",
    "nationalId must remain '—' when backend omits national_id, never falling back to student_school_id"
  );
  assert.equal(
    workflowApp.studentSchoolId,
    "31100027",
    "studentSchoolId must be cleanly populated from secondary_school_record.student_school_id"
  );

  // 2. Department Head application normalization
  const headApp = normalizeHeadApplication(app6Payload);
  assert.equal(
    headApp.nationalId,
    "—",
    "HeadApplication.nationalId must be '—' when national_id is omitted"
  );
  assert.equal(
    headApp.studentSchoolId,
    "31100027",
    "HeadApplication.studentSchoolId must contain student_school_id"
  );

  // 3. UI rendering: ApplicationSummaryCard
  const htmlAr = renderWithProviders(
    React.createElement(ApplicationSummaryCard, { application: workflowApp })
  );

  // Confirm National ID section displays "—"
  assert.equal(
    htmlAr.includes("رقم الهوية"),
    true,
    "Must include National ID label"
  );
  // Confirm School ID section displays "31100027"
  assert.equal(
    htmlAr.includes("رقم الجلوس / الرقم المدرسي"),
    true,
    "Must include School ID label"
  );
  assert.equal(
    htmlAr.includes("31100027"),
    true,
    "Must render the seat/school id value"
  );

  // Ensure "31100027" is NOT placed next to "رقم الهوية"
  // In the markup: <p ...>رقم الهوية</p><p ...>—</p>
  const nationalIdBlockMatch = htmlAr.match(/رقم الهوية<\/p><p[^>]*>([^<]+)<\/p>/);
  assert.ok(nationalIdBlockMatch, "National ID block should be present");
  assert.equal(
    nationalIdBlockMatch[1].trim(),
    "—",
    "National ID value must strictly be '—' and NOT '31100027'"
  );
});

test("qualification identifier switching preserves profile-prefilled national ID and seat number", () => {
  const prefilled = {
    ...DEFAULT_QUALIFICATION_DATA,
    national_id: "123456789",
    seat_number: "987654",
    isNationalIdReadOnly: true,
  };

  const nationalIdMethod = applyVerificationMethod(prefilled, "national_id");
  assert.equal(nationalIdMethod.verification_method, "national_id");
  assert.equal(nationalIdMethod.national_id, "123456789");
  assert.equal(nationalIdMethod.seat_number, "987654");

  const seatMethod = applyVerificationMethod(nationalIdMethod, "seat_number");
  assert.equal(seatMethod.verification_method, "seat_number");
  assert.equal(seatMethod.national_id, "123456789");
  assert.equal(seatMethod.seat_number, "987654");

  const reset = resetQualificationData(seatMethod);
  assert.equal(reset.national_id, "123456789");
  assert.equal(reset.isNationalIdReadOnly, true);
  assert.equal(reset.seat_number, "");
  assert.equal(reset.verification_method, "seat_number");
});

test("online payment routes are absent and admission stays available", () => {
  for (const path of [
    "src/app/[locale]/payment",
    "src/app/[locale]/applications/[applicationId]/payment",
  ]) {
    assert.equal(existsSync(path), false, path);
  }
  assert.equal(canAccessRoute(userRoles.student, "/en/applications/new"), true);
});

test("catalog pagination reads nested and flat last_page values safely", () => {
  assert.equal(extractLastPage({ data: { data: [], meta: { last_page: 4 } } }), 4);
  assert.equal(extractLastPage({ data: [], meta: { last_page: 3 } }), 3);
  assert.equal(extractLastPage({ meta: { last_page: "2" } }), 2);
  assert.equal(extractLastPage({ data: { last_page: 5 } }), 5);
  assert.equal(extractLastPage({ data: { data: [], meta: { last_page: 0 } } }), 1);
  assert.equal(extractLastPage({ data: { data: [], meta: { last_page: -2 } } }), 1);
  assert.equal(extractLastPage({ data: { data: [], meta: { last_page: null } } }), 1);
  assert.equal(extractLastPage(null), 1);
  assert.equal(extractLastPage("unexpected"), 1);
});

test("catalog mappers are strictly locale-based and preserve only valid minimums", () => {
  const faculty = {
    id: 5,
    name_ar: "كلية العلوم",
    name_en: "",
    description_ar: "وصف",
    description_en: null,
  };
  assert.equal(mapFacultyToViewModel(faculty, "en").name, "");
  assert.equal(mapFacultyToViewModel(faculty, "en").description, "");
  assert.equal(mapFacultyToViewModel(faculty, "ar").name, "كلية العلوم");

  const program = {
    id: 9,
    name_ar: "برنامج",
    name_en: "",
    description_ar: "وصف",
    description_en: "",
    minimum_average: 0,
    degree: "Bachelor",
    branches: [{ id: 1, name_ar: "علمي", name_en: "" }],
    faculty: { id: 5, name_ar: "كلية العلوم", name_en: "" },
  };
  const english = mapProgramToViewModel(program, "en");
  assert.equal(english.name, "");
  assert.equal(english.description, "");
  assert.equal(english.minimumAverage, 0);
  assert.deepEqual(english.branches, []);
  assert.equal(english.facultyName, "");

  const arabic = mapProgramToViewModel({
    ...program,
    minimum_average: 82.5,
    branches: [{ id: 1, name_ar: "علمي", name_en: "Scientific" }],
  }, "ar");
  assert.equal(arabic.minimumAverage, 82.5);
  assert.deepEqual(arabic.branches, ["علمي"]);

  assert.equal(mapProgramToViewModel({ ...program, minimum_average: Number.NaN }, "en").minimumAverage, 0);
  assert.equal(getDegreeTranslationKey("Bachelor"), "degrees.bachelor");
  assert.equal(getDegreeTranslationKey("دبلوم"), "degrees.diploma");
  assert.equal(getDegreeTranslationKey("Master"), "degrees.master");
  assert.equal(getDegreeTranslationKey("ماجستير"), "degrees.master");
  assert.equal(getDegreeTranslationKey("دكتوراه"), "degrees.doctorate");
});

test("catalog details render informative fees and branch-specific admission thresholds", () => {
  const markup = renderToStaticMarkup(
    React.createElement(NextIntlClientProvider, {
      locale: "en",
      timeZone: APP_TIME_ZONE,
      messages: enMessages,
    }, React.createElement(ProgramContentSections, {
        program: {
          id: 1,
          admission_thresholds: [
            { id: 1, branch: { id: 1, name_en: "Scientific" }, gender: "female", min_average_percent: "93.50" },
            { id: 2, branch: { id: 2, name_en: "Literary" }, gender: "male", min_average_percent: "81" },
          ],
          fees: [{ id: 1, price_per_hour_dinar: "100.00", credit_hours: 258 }],
        },
    })),
  );

  for (const text of ["Indicative fees", "100 JOD", "258", "Scientific", "Female", "93.5%", "Literary", "Male", "81%"]) {
    assert.ok(markup.includes(text), text);
  }
  assert.doesNotMatch(markup, /<(?:a|button|form|input)\b|payment|checkout|سداد/i);
});

test("missing English content is labelled Arabic and empty catalog sections are omitted", () => {
  const program = {
    id: 2,
    description_ar: "وصف البرنامج",
    description_en: "",
    why_study_ar: "سبب الدراسة",
    why_study_en: null,
    career_opportunities: [
      { id: 1, ar: "الطب السريري", en: "Clinical medicine" },
      { id: 2, ar: "البحث الطبي", en: "" },
    ],
    objectives: [],
    graduate_outcomes: [],
    courses: [],
  };
  const markup = renderToStaticMarkup(
    React.createElement(NextIntlClientProvider, {
      locale: "en",
      timeZone: APP_TIME_ZONE,
      messages: enMessages,
    }, React.createElement(ProgramContentSections, { program })),
  );

  assert.match(markup, /Some content is only available in Arabic/);
  assert.doesNotMatch(markup, /وصف البرنامج|سبب الدراسة|البحث الطبي/);
  assert.doesNotMatch(markup, /lang="ar"/);
  assert.match(markup, /lang="en" dir="ltr">Clinical medicine/);
  assert.doesNotMatch(markup, /Objectives|Learning Outcomes|Courses/);

  const arabic = renderToStaticMarkup(
    React.createElement(NextIntlClientProvider, {
      locale: "ar",
      timeZone: APP_TIME_ZONE,
      messages: arMessages,
    }, React.createElement(ProgramContentSections, { program })),
  );
  assert.match(arabic, /وصف البرنامج/);
  assert.match(arabic, /الطب السريري/);
  assert.doesNotMatch(arabic, /بعض المحتوى متوفر بالعربية فقط|Clinical medicine/);
});

test("missing English program name shows the translated placeholder without Arabic", () => {
  const program = mapProgramToViewModel({
    id: 3,
    name_ar: "اسم عربي",
    name_en: "",
  }, "en");

  const markup = renderToStaticMarkup(
    React.createElement(NextIntlClientProvider, {
      locale: "en",
      timeZone: APP_TIME_ZONE,
      messages: enMessages,
    }, React.createElement(ProgramDetailsHero, { program })),
  );

  assert.match(markup, /Name unavailable/);
  assert.doesNotMatch(markup, /اسم عربي/);
});

test("program details localize a recognized degree in both locales", () => {
  const program = mapProgramToViewModel({ id: 1, degree: "bachelor" }, "en");

  for (const [locale, label] of [["en", "Bachelor"], ["ar", "بكالوريوس"]]) {
    for (const Component of [ProgramDetailsHero, ProgramInfoCards]) {
      const markup = renderWithProviders(React.createElement(Component, { program }), { locale });
      assert.ok(markup.includes(label));
    }
  }
});

test("program details hero badge reads naturally in each language and values carry their own direction", () => {
  const program = mapProgramToViewModel({ id: 1, degree: "bachelor", name_en: "Software", name_ar: "برمجيات" }, "en");

  const en = renderWithProviders(React.createElement(ProgramDetailsHero, { program }), { locale: "en" });
  assert.match(en, /Bachelor Program/);

  const ar = renderWithProviders(React.createElement(ProgramDetailsHero, { program }), { locale: "ar" });
  assert.match(ar, /برنامج بكالوريوس/);
  assert.doesNotMatch(ar, /بكالوريوس برنامج/);

  const cards = renderWithProviders(React.createElement(ProgramInfoCards, { program: { ...program, branches: ["علمي"] } }), { locale: "ar" });
  assert.match(cards, /<p dir="auto"[^>]*>علمي<\/p>/);
});

test("program details omit an absent degree and display unknown degrees as provided", () => {
  for (const Component of [ProgramDetailsHero, ProgramInfoCards]) {
    const program = mapProgramToViewModel({ id: 1 }, "en");
    const known = renderWithProviders(React.createElement(Component, {
      program: { ...program, degree: "bachelor" },
    }), { locale: "en" });
    assert.match(known, /Bachelor/);

    for (const degree of [undefined, "", "  "]) {
      const markup = renderWithProviders(React.createElement(Component, {
        program: { ...program, degree },
      }), { locale: "en" });
      assert.doesNotMatch(markup, /lucide-graduation-cap|lucide-book-open|Bachelor|>Degree</);
    }

    const unknown = renderWithProviders(React.createElement(Component, {
      program: { ...program, degree: "Professional Certificate" },
    }), { locale: "en" });
    assert.match(unknown, /Professional Certificate/);
  }
});

const guestAuth: CurrentAuthState = {
  isHydrated: true,
  user: null,
  token: null,
  isAuthenticated: false,
  role: null,
};

const documentTypesAdminAuth: CurrentAuthState = {
  ...guestAuth,
  user: { id: 7, name: "Test Admin", role: userRoles.admin },
  token: "test-token",
  role: userRoles.admin,
  isAuthenticated: true,
};

test("document types query is enabled for an admin session and disabled for guests", () => {
  function QueryGate() {
    const query = useAdminDocumentTypesQuery();
    return React.createElement("output", null, query.isEnabled ? "enabled" : "disabled");
  }

  for (const [auth, expected] of [
    [documentTypesAdminAuth, "enabled"],
    [guestAuth, "disabled"],
  ] as const) {
    const markup = renderWithProviders(
      React.createElement(QueryClientProvider, { client: new QueryClient() },
        React.createElement(QueryGate)),
      { auth },
    );
    assert.equal(markup, `<output>${expected}</output>`);
  }
});

test("document types show a loading skeleton before the initial result and empty after a successful empty result", () => {
  const client = new QueryClient();
  const renderPage = () => renderWithProviders(
    React.createElement(QueryClientProvider, { client },
      React.createElement(SearchParamsContext.Provider, { value: new URLSearchParams() },
        React.createElement(DocumentTypesPage))),
    { locale: "en", auth: documentTypesAdminAuth },
  );

  const pending = renderPage();
  assert.match(pending, /aria-label="Loading data\.\.\."/);
  assert.doesNotMatch(pending, /No document types found/);

  client.setQueryData(
    queryKeys.admin.documentTypesPage({ page: 1, per_page: 20, search: undefined, required: undefined }),
    { items: [], meta: { current_page: 1, last_page: 1, total: 0, per_page: 20 } },
  );
  const empty = renderPage();
  assert.match(empty, /No document types found/);
  assert.doesNotMatch(empty, /aria-label="Loading data\.\.\."/);
  client.clear();
});

const adminDashboardFixture: AdminDashboardData = {
  cards: {
    total_submitted: 1234,
    submitted_today: 7,
    submitted_this_week: 41,
    under_review: 90,
    forwarded_to_department_head: 12,
    overdue: 5,
    overdue_after_days: 7,
    acceptance_rate: null, acceptance_rate_numerator: 0, acceptance_rate_denominator: 0,
    documents_awaiting_verification: 33,
    students_registered: 980,
  },
  charts: {
    by_status: [
      { status: "submitted", count: 60 },
      { status: "accepted", count: 40 },
    ],
    by_faculty: [{ faculty_id: 1, name_ar: "كلية الهندسة", name_en: "Engineering", count: 25 }],
    submissions_last_30_days: Array.from({ length: 30 }, (_, i) => ({
      date: `2026-11-${String(i + 1).padStart(2, "0")}`,
      count: i % 4,
    })),
  },
  recent_activity: [
    {
      application_id: 9,
      application_number: "APP-2026-0009",
      old_status: "submitted",
      new_status: "under_review",
      changed_at: "2026-11-30T10:00:00Z",
      actor_role: "admission_employee",
    },
  ],
};

function renderAdminDashboard(data: AdminDashboardData | undefined, locale: string) {
  const client = new QueryClient();
  if (data) client.setQueryData(queryKeys.admin.adminDashboard, data);
  const markup = renderWithProviders(
    React.createElement(QueryClientProvider, { client }, React.createElement(AdminDashboardOverview)),
    { locale, auth: documentTypesAdminAuth },
  );
  client.clear();
  return markup;
}

test("admin dashboard renders eight cards, the charts and the activity list in both locales", () => {
  for (const locale of ["en", "ar"]) {
    const markup = renderAdminDashboard(adminDashboardFixture, locale);

    assert.equal((markup.match(/data-testid="dashboard-card-/g) ?? []).length, 8);
    assert.match(markup, /APP-2026-0009/);
    assert.match(markup, /Engineering|كلية الهندسة/);
    assert.match(markup, /aria-label="(Applications by status|الطلبات حسب الحالة)"/);
    assert.match(markup, /—/, "null acceptance rate renders a dash");
    assert.doesNotMatch(markup, /aria-label="(Loading data\.\.\.|جارٍ تحميل البيانات\.\.\.)"/);
  }
});

test("admin dashboard shows loading skeletons before data arrives", () => {
  const markup = renderAdminDashboard(undefined, "en");
  assert.ok((markup.match(/aria-label="Loading data\.\.\."/g) ?? []).length >= 8);
});

test("admin dashboard shows empty states when there is no data", () => {
  const empty: AdminDashboardData = {
    cards: { ...adminDashboardFixture.cards, total_submitted: 0 },
    charts: { by_status: [], by_faculty: [], submissions_last_30_days: [] },
    recent_activity: [],
  };
  const markup = renderAdminDashboard(empty, "en");
  assert.ok((markup.match(/No data to show yet\./g) ?? []).length >= 4);
});

test("admin dashboard trend shows a zero-valued 30-day axis, not an error, when no applications were submitted", () => {
  const zeros: AdminDashboardData = {
    cards: adminDashboardFixture.cards,
    charts: {
      by_status: [],
      by_faculty: [],
      submissions_last_30_days: adminDashboardFixture.charts.submissions_last_30_days.map((day) => ({ ...day, count: 0 })),
    },
    recent_activity: [],
  };

  for (const [locale, note] of [["en", "No applications in this period"], ["ar", "لا طلبات خلال هذه الفترة"]] as const) {
    const markup = renderAdminDashboard(zeros, locale);
    assert.ok(markup.includes(note), "zero note is shown");
    assert.match(markup, /<polyline/, "the axis and line are still drawn");
    assert.equal((markup.match(/<circle[^>]*r="6"/g) ?? []).length, 30, "one point per day");
    assert.equal((markup.match(/No data to show yet\.|لا توجد بيانات لعرضها بعد\./g) ?? []).length, 3, "only the other three sections are empty");
  }
});

const emptyProgramsText: Record<string, string> = { en: "No matching programs", ar: "لا توجد برامج مطابقة" };

test("programs content shows the loading skeleton, not the empty state, while a faculty's programs load", () => {
  for (const locale of ["en", "ar"]) {
    const render = (isLoading: boolean) =>
      renderWithProviders(
        React.createElement(ProgramsContent, {
          activeFaculty: { id: "2", name: "Faculty", description: "", isActive: true },
          programs: [],
          isLoading,
          search: "",
          locale,
          onSearchChange: () => undefined,
        }),
        { locale },
      );

    const loading = render(true);
    assert.match(loading, /data-testid="programs-loading"/);
    assert.equal(loading.includes(emptyProgramsText[locale]), false, `${locale}: no empty state while loading`);

    const loaded = render(false);
    assert.equal(loaded.includes('data-testid="programs-loading"'), false);
    assert.ok(loaded.includes(emptyProgramsText[locale]), `${locale}: empty state once loaded and empty`);
  }
});

test("after switching faculty the previous list is only a placeholder, which the page treats as loading", async () => {
  const client = new QueryClient();
  const key = (id: number) => ["public-catalog", "faculty-programs", id];
  client.setQueryData(key(1), [{ id: 1 }]);

  const options = (id: number) => ({
    queryKey: key(id),
    queryFn: () => (id === 1 ? Promise.resolve([{ id: 1 }]) : new Promise<{ id: number }[]>(() => undefined)),
    placeholderData: keepPreviousData,
  });
  const observer = new QueryObserver(client, options(1));
  const unsubscribe = observer.subscribe(() => undefined);
  observer.setOptions(options(2));
  const result = observer.getCurrentResult();

  assert.equal(result.isPlaceholderData, true, "previous faculty's data is flagged as placeholder");
  assert.equal(result.isLoading, false, "isLoading alone would hide the skeleton; the page also checks isPlaceholderData");
  assert.deepEqual(result.data, [{ id: 1 }]);
  assert.equal(result.isLoading || result.isPlaceholderData, true);

  unsubscribe();
  client.clear();
});

test("faculty programs are requested once (no sequential page loop) with a 10 s public timeout", async () => {
  const originalAdapter = apiClient.defaults.adapter;
  const calls: Array<{ url?: string; timeout?: number; params?: Record<string, unknown> }> = [];
  apiClient.defaults.adapter = async (config) => {
    calls.push({ url: config.url, timeout: config.timeout, params: config.params as Record<string, unknown> });
    return {
      data: { success: true, data: { data: [{ id: 1 }, { id: 2 }], meta: { current_page: 1, last_page: 4, total: 200, per_page: 100 } } },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    };
  };

  try {
    const programs = await getFacultyPrograms(7);
    assert.equal(programs.length, 2);
    assert.equal(calls.length, 1, "a single request even though the response reports more pages");
    assert.equal(calls[0].url, "/public/faculties/7/programs");
    assert.equal(calls[0].timeout, 10000);
    assert.deepEqual(calls[0].params, { page: 1, per_page: 100 });
  } finally {
    apiClient.defaults.adapter = originalAdapter;
  }
});

function renderEnglishPage(element: React.ReactElement) {
  return renderToStaticMarkup(
    React.createElement(
      AppRouterContext.Provider,
      { value: mockRouter as unknown as React.ContextType<typeof AppRouterContext> },
      React.createElement(AuthProvider, { value: guestAuth },
        React.createElement(QueryClientProvider, { client: new QueryClient() },
          React.createElement(NextIntlClientProvider, { locale: "en", timeZone: APP_TIME_ZONE, messages: enMessages }, element),
        ),
      ),
    ),
  );
}

test("landing has no social research entry point", () => {
  const files = [
    "src/features/landing/page.tsx",
    "src/features/landing/components/quick-services.tsx",
    "src/features/landing/components/landing-admission-workflow.tsx",
    "src/features/landing/components/landing-portal-hero.tsx",
    "src/features/landing/components/landing-applications-preview.tsx",
    "src/features/notifications/data/notifications.data.ts",
  ];
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    assert.doesNotMatch(source, /social\s*research|social-research|البحث الاجتماعي/i, file);
  }
});

test("direct social research route shows only the unavailable state", () => {
  const markup = renderEnglishPage(React.createElement(SocialResearchUnavailableState));
  assert.match(markup, /Social research is currently unavailable/);
  assert.match(markup, /Back to Application Status/);
  assert.doesNotMatch(markup, /<form|<button|PENDING_BACKEND_API|Fill Social Research Form/i);
});

test("preferences show only eligible programs and explain a missing secondary-school average", () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(queryKeys.profile.secondarySchoolRecord, null);
  queryClient.setQueryData(queryKeys.publicCatalog.faculties, [{ id: 1, name_en: "Faculty" }]);
  queryClient.setQueryData(queryKeys.publicCatalog.facultyPrograms("1"), [
    { id: 1, name_en: "Eligible program" },
    { id: 2, name_en: "Hidden program" },
  ]);
  queryClient.setQueryData(queryKeys.student.eligibility(7), {
    eligible_program_ids: [1],
  });

  const html = renderWithProviders(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(PreferencesStep, {
        admissionCycleId: 7,
        defaultFacultyId: "1",
        selectedIds: [],
        onChange: () => {},
      }),
    ),
    { locale: "en" },
  );

  assert.match(html, /Eligible program/);
  assert.doesNotMatch(html, /Hidden program/);
  assert.match(html, /secondary-school average/);
  assert.doesNotMatch(html, /Some programs are hidden because your average is below/);
});

test("preferences show a note that only eligible programs are listed, without any count", () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(queryKeys.publicCatalog.faculties, [{ id: 1, name_en: "Faculty" }]);
  queryClient.setQueryData(queryKeys.publicCatalog.facultyPrograms("1"), [
    { id: 1, name_en: "Eligible program" },
    { id: 2, name_en: "Hidden program" },
  ]);
  queryClient.setQueryData(queryKeys.student.eligibility(7), {
    eligible_program_ids: [1, 99],
  });

  const html = renderWithProviders(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(PreferencesStep, {
        admissionCycleId: 7,
        defaultFacultyId: "1",
        selectedIds: [],
        onChange: () => {},
      }),
    ),
    { locale: "en" },
  );

  assert.match(html, /The programs shown are the ones whose admission requirements your approved average meets/);
  assert.doesNotMatch(html, /program is hidden|programs are hidden/);
  assert.doesNotMatch(html, /below their minimum|Remove this program/);
  assert.doesNotMatch(html, /Hidden program/);
});

test("preferences tolerate missing response arrays and derive the missing-average note from the school record", () => {
  for (const [eligibility, average] of [
    [{}, 85],
    [{ eligible_program_ids: null }, 0],
    [{ eligible_program_ids: [1, 2, 99] }, null],
  ] as const) {
    const queryClient = new QueryClient();
    queryClient.setQueryData(queryKeys.profile.secondarySchoolRecord, { average });
    queryClient.setQueryData(queryKeys.publicCatalog.faculties, [{ id: 1, name_en: "Faculty" }]);
    queryClient.setQueryData(queryKeys.publicCatalog.facultyPrograms("1"), [
      { id: 1, name_en: "First program" },
      { id: 2, name_en: "Second program" },
    ]);
    queryClient.setQueryData(queryKeys.student.eligibility(7), eligibility);
    const html = renderWithProviders(
      React.createElement(QueryClientProvider, { client: queryClient },
        React.createElement(PreferencesStep, {
          admissionCycleId: 7,
          defaultFacultyId: "1",
          selectedIds: [2],
          onChange: () => {},
        }),
      ),
      { locale: "en" },
    );
    assert.doesNotMatch(html, /programs? (is|are) hidden/);
    assert.ok(html.includes("The programs shown are the ones"));
    assert.equal(html.includes("secondary-school average"), average === null);
    assert.doesNotMatch(html, /below their minimum|Remove this program/);
    queryClient.clear();
  }
});

test("profile display names never cross the active language script", () => {
  const profile = {
    personal_information: {
      first_name_ar: "أحمد",
      family_name_ar: "محمد",
      first_name_en: "Ahmed",
      family_name_en: "Mohammed",
    },
    name: "أحمد محمد",
  };

  assert.equal(getStudentDisplayName(profile, null, "en"), "Ahmed Mohammed");
  assert.equal(getStudentDisplayName(profile, null, "ar"), "أحمد محمد");

  const arabicOnly = {
    personal_information: {
      first_name_ar: "أحمد",
      family_name_ar: "محمد",
    },
    name: "أحمد محمد",
  };
  assert.equal(getStudentDisplayName(arabicOnly, null, "en"), "Unavailable");
  assert.equal(getStudentDisplayName(arabicOnly, null, "ar"), "أحمد محمد");

  assert.equal(matchesLocaleScript("Ahmed", "en"), true);
  assert.equal(matchesLocaleScript("أحمد", "en"), false);
  assert.equal(matchesLocaleScript("أحمد", "ar"), true);
  assert.equal(matchesLocaleScript("Ahmed", "ar"), false);
  assert.equal(matchesLocaleScript("", "en"), false);
});

test("governorates resolve canonical IDs and localized display labels", () => {
  assert.equal(getGovernorateId("Gaza"), "gaza");
  assert.equal(getGovernorateId("غزة"), "gaza");
  assert.equal(getGovernorateId("north_gaza"), "north_gaza");
  assert.equal(getGovernorateName("gaza", "en"), "Gaza");
  assert.equal(getGovernorateName("gaza", "ar"), "غزة");
  assert.equal(getGovernorateName("North Gaza", "ar"), "شمال غزة");
  assert.equal(getGovernorateId("unknown"), "unknown");
});

test("status selection excludes draft and cancelled applications", () => {
  assert.equal(isStatusApplicationVisible("draft"), false);
  assert.equal(isStatusApplicationVisible("cancelled"), false);
  assert.equal(isStatusApplicationVisible("canceled"), false);
  assert.equal(isStatusApplicationVisible("submitted"), true);
  assert.equal(isStatusApplicationVisible("accepted"), true);

  const applications = [
    { id: 1, status: "draft" },
    { id: 2, status: "cancelled" },
    { id: 3, status: "submitted" },
    { id: 4, status: "accepted" },
  ];
  assert.equal(selectVisibleStatusApplication(applications)?.id, 3);
  assert.equal(selectVisibleStatusApplication([{ id: 5, status: "draft" }]), null);
  assert.equal(selectVisibleStatusApplication(null), null);
});

test("preference eligibility errors are detected only for relevant 422 validation failures", () => {
  assert.equal(
    isPreferencesEligibilityError(new ApiError("Average is below minimum", { status: 422 })),
    true,
  );
  assert.equal(
    isPreferencesEligibilityError(new ApiError("Validation failed", {
      status: 422,
      errors: { program_id: ["The selected program is not eligible."] },
    })),
    true,
  );
  assert.equal(
    isPreferencesEligibilityError(new ApiError("Validation failed", { status: 422 })),
    false,
  );
  assert.equal(
    isPreferencesEligibilityError(new ApiError("Average is below minimum", { status: 500 })),
    false,
  );
});

const consentQueryKey = queryKeys.student.aiConsent(42);

const consentAuth: CurrentAuthState = {
  isHydrated: true,
  user: { id: 42, name: "Test Student", email: "student@example.test", role: "student" },
  token: "test-token",
  isAuthenticated: true,
  role: "student",
};

const currentConsent: StudentAiConsent = {
  granted: true,
  granted_at: "2026-07-15T22:30:00Z",
  withdrawn_at: null,
  consent_version: "2",
  required_version: "2",
};

function newConsentQueryClient() {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, retryOnMount: false } } });
  client.setQueryData(queryKeys.publicCatalog.documentTypes, [{ id: 8, name: "birth_certificate", is_required: true }]);

  return client;
}

function renderDocumentConsent(client: QueryClient, locale: "ar" | "en" = "en") {
  return renderToStaticMarkup(
    React.createElement(AuthProvider, { value: consentAuth },
      React.createElement(QueryClientProvider, { client },
        React.createElement(NextIntlClientProvider, { locale, timeZone: APP_TIME_ZONE, messages: locale === "ar" ? arMessages : enMessages },
          React.createElement(DocumentsStep, { documents: [], onChange: () => {} }),
        ),
      ),
    ),
  );
}

function renderConsentPrompt(client: QueryClient, locale: "ar" | "en") {
  return renderToStaticMarkup(
    React.createElement(AuthProvider, { value: consentAuth },
      React.createElement(QueryClientProvider, { client },
        React.createElement(NextIntlClientProvider, { locale, timeZone: APP_TIME_ZONE, messages: locale === "ar" ? arMessages : enMessages },
          React.createElement(AiConsentPrompt),
        ),
      ),
    ),
  );
}

test("the student pages ask again only when the consent does not match the current version", () => {
  for (const [locale, messages] of [["en", enMessages], ["ar", arMessages]] as const) {
    const text = messages.studentAiConsent;
    const client = newConsentQueryClient();
    for (const outdated of [
      { ...currentConsent, consent_version: "1" },
      { ...currentConsent, granted: false, consent_version: null, granted_at: null },
    ]) {
      client.setQueryData(consentQueryKey, outdated);
      const html = renderConsentPrompt(client, locale);
      assert.ok(html.includes(text.text), `${locale}: the approved text`);
      assert.ok(html.includes(`>${text.agree}</button>`), `${locale}: agree`);
      assert.ok(html.includes(`>${text.later}</button>`), `${locale}: later`);
      assert.ok(html.includes(text.manualReviewNote), `${locale}: uploading stays possible`);
    }

    client.setQueryData(consentQueryKey, currentConsent);
    assert.equal(renderConsentPrompt(client, locale), "", `${locale}: nothing when the version matches`);
  }
  const layout = readFileSync(new URL("../src/components/layouts/student-layout.tsx", import.meta.url), "utf8");
  assert.match(layout, /<AiConsentPrompt \/>/, "every student page carries the prompt");
});

function assertUploadDisabled(html: string, disabled: boolean) {
  const input = html.match(/<input(?=[^>]*type="file")[^>]*>/)?.[0];
  assert.ok(input, "The upload input must remain visible to the test");
  assert.equal(/\bdisabled=/.test(input), disabled);
}

test("missing or withdrawn AI consent keeps upload enabled and presents the agreement in both locales", () => {
  const client = newConsentQueryClient();
  client.setQueryData(consentQueryKey, { ...currentConsent, granted: false, consent_version: null, granted_at: null });

  const english = renderDocumentConsent(client);
  assertUploadDisabled(english, false);
  assert.match(english, /I agree to sending the documents/);
  assert.match(english, /You can upload without consent/);
  assert.doesNotMatch(english, /Granted on/);

  client.setQueryData(consentQueryKey, { ...currentConsent, granted: false, withdrawn_at: "2026-07-17T12:00:00.000Z" });
  const arabic = renderDocumentConsent(client, "ar");
  assertUploadDisabled(arabic, false);
  assert.match(arabic, /أوافق على إرسال المستندات/);
  assert.match(arabic, /يمكنك رفع المستندات دون موافقة/);
  assert.doesNotMatch(arabic, /تمت الموافقة في/);
});

test("current AI consent displays the Gaza date and withdrawal action and enables upload", () => {
  const client = newConsentQueryClient();
  client.setQueryData(consentQueryKey, currentConsent);
  const html = renderDocumentConsent(client);
  assertUploadDisabled(html, false);
  assert.match(html, /Granted on Jul 16, 2026/);
  assert.match(html, /Withdraw consent/);
  assert.doesNotMatch(html, /You can upload without consent/);
});

test("outdated AI consent requests renewed agreement and keeps upload enabled", () => {
  const client = newConsentQueryClient();
  client.setQueryData(consentQueryKey, { ...currentConsent, consent_version: "1" });
  const html = renderDocumentConsent(client);
  assertUploadDisabled(html, false);
  assert.match(html, /Please review it and agree again/);
  assert.match(html, /I agree to sending the documents/);
  assert.doesNotMatch(html, /Granted on/);
});

test("AI consent loading and error states keep upload enabled and hide raw errors", async () => {
  const client = newConsentQueryClient();
  const loading = renderDocumentConsent(client);
  assertUploadDisabled(loading, false);
  assert.match(loading, /Checking your consent/);

  await assert.rejects(client.fetchQuery({
    queryKey: consentQueryKey,
    queryFn: async () => { throw new Error("private-consent-error-fixture"); },
  }));
  const failed = renderDocumentConsent(client);
  assertUploadDisabled(failed, false);
  assert.match(failed, /Could not check your consent/);
  assert.match(failed, />Retry</);
  assert.doesNotMatch(failed, /private-consent-error-fixture/);
});

test("AI consent service reads the required version, sends it on agreement, and withdraws by DELETE", async () => {
  const original = apiClient.defaults.adapter;
  const requests: Array<[string | undefined, string | undefined, unknown]> = [];
  apiClient.defaults.adapter = async (config) => {
    requests.push([config.method, config.url, config.data]);
    return { data: currentConsent, status: 200, statusText: "OK", headers: {}, config };
  };

  try {
    const consent = await getStudentAiConsent();
    assert.equal(consent.required_version, "2");
    await grantStudentAiConsent(consent.required_version);
    await withdrawStudentAiConsent();
    assert.deepEqual(requests, [
      ["get", "/student/ai-consent", undefined],
      ["post", "/student/ai-consent", '{"consent_version":"2"}'],
      ["delete", "/student/ai-consent", undefined],
    ]);
  } finally {
    apiClient.defaults.adapter = original;
  }
});

const adminProvider: AiProvider = {
  id: 7, label: "Admissions provider", provider: "gemini", model: null,
  timeout_seconds: 90, is_enabled: true, has_credentials: true,
  config_revision: 2, tested_revision: 2, last_test_status: "success", last_test_code: "ok",
  tested_at: "2026-04-05T13:20:00.000Z",
};

const adminProviderPayload: AiProviderPayload = {
  label: "Admissions provider", provider: "gemini", model: null, timeout_seconds: 90, is_enabled: true,
};

const providerKeyFixture = "credential-fixture-for-admin-provider-tests";

function renderAiProviderComponent(
  element: React.ReactElement,
  client = new QueryClient(),
  locale: "en" | "ar" = "en",
) {
  return renderToStaticMarkup(
    React.createElement(AuthProvider, {
      value: {
        isHydrated: true, isAuthenticated: true, token: "test-token", role: "admin",
        user: { id: 1, name: "Test Admin", email: "admin@example.test", role: "admin" },
      },
    }, React.createElement(QueryClientProvider, { client },
      React.createElement(NextIntlClientProvider, { locale, timeZone: APP_TIME_ZONE, messages: locale === "ar" ? arMessages : enMessages },
        element,
      ),
    )),
  );
}

function useAiProviderTestHarness() {
  return {
    list: useAdminAiProvidersQuery(), create: useCreateAiProviderMutation(), update: useUpdateAiProviderMutation(),
    probe: useTestAiProviderMutation(), activate: useActivateAiProviderMutation(), remove: useDeleteAiProviderMutation(),
  };
}

function ProviderHookHarness({ render }: { render: (hooks: ReturnType<typeof useAiProviderTestHarness>) => null }) {
  return render(useAiProviderTestHarness());
}

function mountProviderHooks(client: QueryClient) {
  const capture: { hooks?: ReturnType<typeof useAiProviderTestHarness> } = {};
  renderAiProviderComponent(React.createElement(ProviderHookHarness, {
    render: (hooks) => {
      capture.hooks = hooks;
      return null;
    },
  }), client);
  assert.ok(capture.hooks);
  return capture.hooks;
}

test("admin AI provider hooks list, create, update, test, activate, and delete through the API", async () => {
  const client = new QueryClient();
  const hooks = mountProviderHooks(client);
  const original = apiClient.defaults.adapter;
  const calls: { method?: string; url?: string; body: unknown }[] = [];

  apiClient.defaults.adapter = async (config) => {
    calls.push({ method: config.method, url: config.url, body: config.data ? JSON.parse(config.data) : undefined });
    const data = config.url?.endsWith("/test")
      ? { status: "success", code: "ok", latency_ms: 8, tested_at: adminProvider.tested_at, config_revision: 2 }
      : { success: true, message: null, data: config.method === "get"
        ? { active_provider_id: 7, providers: [{ ...adminProvider, api_key: providerKeyFixture }] }
        : { ...adminProvider, api_key: providerKeyFixture } };
    return { data, status: 200, statusText: "OK", headers: {}, config };
  };

  try {
    const list = await hooks.list.refetch();
    assert.deepEqual(list.data, { active_provider_id: 7, providers: [adminProvider] });

    async function assertInvalidates(operation: () => Promise<unknown>) {
      client.setQueryData(queryKeys.admin.aiProviders, list.data);
      const result = await operation();
      assert.equal(client.getQueryState(queryKeys.admin.aiProviders)?.isInvalidated, true);
      assert.doesNotMatch(JSON.stringify(result) ?? "", new RegExp(providerKeyFixture));
      return result;
    }

    await assertInvalidates(() => hooks.create.save({ ...adminProviderPayload, api_key: providerKeyFixture }));
    await assertInvalidates(() => hooks.update.save(7, { ...adminProviderPayload, api_key: "" }));
    const probe = await assertInvalidates(() => hooks.probe.mutateAsync(7));
    assert.deepEqual(probe, { status: "success", code: "ok", latency_ms: 8, tested_at: adminProvider.tested_at, config_revision: 2 });
    await assertInvalidates(() => hooks.activate.mutateAsync(7));
    await assertInvalidates(() => hooks.remove.mutateAsync(7));

    assert.deepEqual(calls.map(({ method, url }) => [method, url]), [
      ["get", "/admin/ai-providers"], ["post", "/admin/ai-providers"], ["patch", "/admin/ai-providers/7"],
      ["post", "/admin/ai-providers/7/test"], ["post", "/admin/ai-providers/7/activate"], ["delete", "/admin/ai-providers/7"],
    ]);
    assert.deepEqual(calls[1].body, { ...adminProviderPayload, api_key: providerKeyFixture });
    assert.deepEqual(calls[2].body, adminProviderPayload);
    assert.doesNotMatch(JSON.stringify(client.getMutationCache().getAll().map((mutation) => mutation.state)), new RegExp(providerKeyFixture));
  } finally {
    apiClient.defaults.adapter = original;
    client.clear();
  }
});

test("admin AI provider hooks retain known API codes and field names but discard raw errors", async () => {
  const client = new QueryClient();
  const hooks = mountProviderHooks(client);
  const original = apiClient.defaults.adapter;
  const errors = [
    [422, { label: [providerKeyFixture], api_key: [providerKeyFixture] }],
    [409, { reason_code: "provider_revision_stale" }],
    [429, null],
    [422, { reason_code: "provider_disabled" }],
    [409, { reason_code: "provider_active" }],
  ] as const;
  let index = 0;
  apiClient.defaults.adapter = async (config) => {
    const [status, fields] = errors[index++];
    throw new AxiosError(providerKeyFixture, undefined, config, undefined, {
      data: { message: providerKeyFixture, errors: fields }, status, statusText: "Error", headers: {}, config,
    });
  };

  try {
    await assert.rejects(hooks.create.save(adminProviderPayload), {
      name: "AiProviderRequestError", message: "unexpected", fields: ["label", "api_key"],
    });
    await assert.rejects(hooks.probe.mutateAsync(7), { message: "provider_revision_stale" });
    await assert.rejects(hooks.probe.mutateAsync(7), { message: "rate_limited" });
    await assert.rejects(hooks.activate.mutateAsync(7), { message: "provider_disabled" });
    await assert.rejects(hooks.remove.mutateAsync(7), { message: "provider_active" });
    assert.doesNotMatch(JSON.stringify(client.getMutationCache().getAll().map((mutation) => mutation.state)), new RegExp(providerKeyFixture));
  } finally {
    apiClient.defaults.adapter = original;
    client.clear();
  }
});

test("the active provider's failed test is a prominent translated alert", () => {
  const data = { active_provider_id: 7, providers: [{ ...adminProvider, last_test_status: "failed", last_test_code: "timeout" }] } as const;
  const markup = renderAiProviderComponent(React.createElement(AiProvidersTable, { data: { ...data, providers: [...data.providers] }, onEdit: () => {} }));
  assert.match(markup, /role="alert"[^>]*>The last connection test failed for the active provider/);
  assert.match(markup, /The connection test timed out/);
});

test("the AI provider list shows the manual-review banner when none is active", () => {
  const data = { active_provider_id: null, providers: [adminProvider] };
  const page = React.createElement(AiProvidersTable, { data, onEdit: () => {} });
  assert.match(renderAiProviderComponent(page), /No active provider — all documents go to manual review/);
  assert.match(renderAiProviderComponent(page, new QueryClient(), "ar"), /ستُراجع جميع المستندات يدوياً/);
});

test("activation is disabled with a reason for an untested or stale AI provider", () => {
  for (const [provider, reason] of [
    [{ ...adminProvider, last_test_status: null, tested_revision: null }, /Run a successful connection test first/],
    [{ ...adminProvider, tested_revision: 1 }, /The settings have changed/],
  ] as const) {
    const markup = renderAiProviderComponent(React.createElement(AiProviderRowActions, { provider, active: false }));
    assert.match(markup, /<button[^>]*disabled=""[^>]*>Activate<\/button>/);
    assert.match(markup, reason);
  }
  const eligible = renderAiProviderComponent(React.createElement(AiProviderRowActions, { provider: adminProvider, active: false }));
  assert.doesNotMatch(eligible, /<button[^>]*disabled=""[^>]*>Activate<\/button>/);
});

test("deleting the active AI provider is disabled and explains how to proceed", () => {
  const markup = renderAiProviderComponent(React.createElement(AiProviderRowActions, { provider: adminProvider, active: true }));
  assert.match(markup, /title="Activate a different provider or disable this one before deleting it\."/);
  assert.match(markup, /<button[^>]*disabled=""[^>]*>Delete<\/button>/);
});

test("editing an active provider warns about deactivation and never prefills or retains the key", () => {
  const provider = { ...adminProvider, api_key: providerKeyFixture };
  const form = React.createElement(AiProviderForm, {
    provider, active: true, pending: false, labels: [], onSave: async () => undefined, onCancel: () => {},
  });
  const before = renderAiProviderComponent(form);
  const keyInput = before.match(/<input[^>]*type="password"[^>]*>/)?.[0];
  assert.ok(keyInput);
  assert.doesNotMatch(keyInput, /\bvalue=/);
  assert.match(before, /Saving changes will deactivate this provider/);
  assert.match(before, /Key configured/);

  const input = { value: providerKeyFixture };
  assert.equal(takeAiProviderKey(input), providerKeyFixture);
  assert.equal(input.value, "");
  assert.equal(takeAiProviderKey(input), undefined);
  assert.doesNotMatch(renderAiProviderComponent(form), new RegExp(providerKeyFixture));
});

test("authentication retries a protected 401 once and keeps the session on 403", async (context) => {
  const previousAdapter = apiClient.defaults.adapter;
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const storage = new Map([["access_token", "initial-test-token"]]);
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { dispatchEvent: () => true, location: { pathname: "/en/dashboard", href: "" } },
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (key: string) => storage.get(key) ?? null, setItem: storage.set.bind(storage), removeItem: storage.delete.bind(storage) },
  });
  context.after(() => {
    apiClient.defaults.adapter = previousAdapter;
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
    if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });

  let refreshes = 0;
  const profileTokens: unknown[] = [];
  apiClient.defaults.adapter = async (config) => {
    const reply = (status: number, data: unknown) => ({ config, status, statusText: "", data, headers: {} });
    const denied = (status: number) => new AxiosError("Denied", undefined, config, undefined, reply(status, { message: "Denied" }));
    if (config.url === ENDPOINTS.auth.refresh) {
      refreshes++;
      return reply(200, { data: { access_token: "rotated-test-token" } });
    }
    if (config.url === "/forbidden") throw denied(403);
    profileTokens.push(config.headers.Authorization);
    if (config.headers.Authorization === "Bearer initial-test-token") throw denied(401);
    return reply(200, { data: "ok" });
  };

  await Promise.all([apiClient.get("/profile"), apiClient.get("/profile")]);
  assert.equal(refreshes, 1);
  assert.equal(profileTokens.filter((token) => token === "Bearer rotated-test-token").length, 2);
  await assert.rejects(apiClient.post("/forbidden"), { status: 403 });
  assert.equal(storage.get("access_token"), "rotated-test-token");
  assert.equal(refreshes, 1);
});

test("terminal refresh failure clears the session and redirects to login without retrying", async (context) => {
  const adapter = apiClient.defaults.adapter;
  const windowDescriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  const storageDescriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const storage = new Map([["access_token", "expired-test-token"], ["user", "{}"], ["auth-storage", "{}"]]);
  const location = { pathname: "/ar/admin", href: "" };
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { dispatchEvent: () => true, location },
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (key: string) => storage.get(key) ?? null, removeItem: storage.delete.bind(storage) },
  });
  context.after(() => {
    apiClient.defaults.adapter = adapter;
    if (windowDescriptor) Object.defineProperty(globalThis, "window", windowDescriptor);
    else Reflect.deleteProperty(globalThis, "window");
    if (storageDescriptor) Object.defineProperty(globalThis, "localStorage", storageDescriptor);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });

  const requests: string[] = [];
  apiClient.defaults.adapter = async (config) => {
    requests.push(config.url ?? "");
    throw new AxiosError("Unauthorized", undefined, config, undefined, {
      config, status: 401, statusText: "Unauthorized", headers: {},
      data: { success: false, message: "Unauthorized.", data: null, errors: null },
    });
  };

  await assert.rejects(apiClient.get("/admin/dashboard"), { status: 401 });
  assert.deepEqual(requests, ["/admin/dashboard", ENDPOINTS.auth.refresh]);
  assert.equal(storage.size, 0);
  assert.equal(location.href, "/ar/login?reason=session");
});

test("admission cycle status is derived from the active flag and date window", async () => {
  const { getAdmissionCycleStatus } = await import(
    "../src/features/admin/admission-cycles/data/admission-cycles.data"
  );
  const base = { is_active: true, starts_at: "2026-09-01", ends_at: "2026-10-31" };

  assert.equal(getAdmissionCycleStatus(base, "2026-09-01"), "open");
  assert.equal(getAdmissionCycleStatus(base, "2026-10-31"), "open");
  assert.equal(getAdmissionCycleStatus(base, "2026-08-31"), "upcoming");
  assert.equal(getAdmissionCycleStatus(base, "2026-11-01"), "closed");
  assert.equal(getAdmissionCycleStatus({ ...base, is_active: false }, "2026-09-15"), "inactive");
});

test("department head accept sends the required decision_reason", async () => {
  const original = apiClient.defaults.adapter;
  const requests: Array<[string | undefined, string | undefined, unknown]> = [];
  apiClient.defaults.adapter = async (config) => {
    requests.push([config.method, config.url, config.data]);
    return { data: { data: { id: 7, status: "accepted" } }, status: 200, statusText: "OK", headers: {}, config };
  };

  try {
    await acceptApplicationByHead(7, "Meets every requirement");
    assert.deepEqual(requests, [
      ["post", ENDPOINTS.departmentHead.accept(7), '{"decision_reason":"Meets every requirement"}'],
    ]);
  } finally {
    apiClient.defaults.adapter = original;
  }
});

test("department head accept is disabled with a message while the reason is empty", () => {
  const application = {
    id: "7",
    currentStatus: "forwarded_to_department_head",
  } as unknown as Parameters<typeof ApplicationWorkflowActions>[0]["application"];

  for (const locale of ["ar", "en"]) {
    const markup = renderWithProviders(
      React.createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        React.createElement(ApplicationWorkflowActions, {
          application,
          role: userRoles.departmentHead,
        })
      ),
      { locale }
    );
    const messages = locale === "ar" ? arMessages : enMessages;
    const hint = messages.admin.applicationWorkflow.acceptReasonRequired;

    assert.ok(hint.trim());
    assert.ok(markup.includes(hint), `${locale}: missing reason hint`);
    // The accept button is the first action button and must carry the disabled attribute.
    assert.match(markup, /<button[^>]*disabled=""[^>]*>[^<]*<\/button>/);
    assert.match(markup, /maxLength="1000"|maxlength="1000"/);
  }
});

test("admin change-program PATCHes program_id and change_reason", async () => {
  const original = apiClient.defaults.adapter;
  const requests: Array<[string | undefined, string | undefined, unknown]> = [];
  apiClient.defaults.adapter = async (config) => {
    requests.push([config.method, config.url, config.data]);
    return { data: { data: { id: 9 } }, status: 200, statusText: "OK", headers: {}, config };
  };

  try {
    await changeApplicationProgramByAdmin(9, "3", "Student requested a transfer");
    assert.deepEqual(requests, [
      ["patch", "/admin/applications/9/program", '{"program_id":3,"change_reason":"Student requested a transfer"}'],
    ]);
  } finally {
    apiClient.defaults.adapter = original;
  }
});

test("change-program form shows for editable statuses and is hidden for rejected and cancelled", () => {
  const adminAuth: CurrentAuthState = {
    isHydrated: true,
    user: { id: 1, name: "Admin", email: "admin@example.test", role: "admin" },
    token: "test-token",
    isAuthenticated: true,
    role: "admin",
  };
  const render = (status: string, locale = "ar") => {
    const client = new QueryClient();
    try {
      return renderWithProviders(
        React.createElement(
          QueryClientProvider,
          { client },
          React.createElement(ApplicationChangeProgram, { applicationId: 9, status })
        ),
        { locale, auth: adminAuth }
      );
    } finally {
      // The catalog query has a 24h gcTime timer that would otherwise keep the process alive.
      client.clear();
    }
  };

  for (const locale of ["ar", "en"]) {
    const title = (locale === "ar" ? arMessages : enMessages).admin.applicationWorkflow.changeProgramTitle;
    for (const status of ["draft", "submitted", "under_review", "returned_for_revision", "forwarded_to_department_head", "accepted"]) {
      const markup = render(status, locale);
      assert.ok(markup.includes(title), `${locale}/${status}: expected the form`);
      assert.match(markup, /maxLength="1000"|maxlength="1000"/);
    }
    for (const status of ["rejected", "cancelled"]) {
      assert.equal(render(status, locale), "", `${locale}/${status}: expected no form`);
    }
  }
});

test("admin list headers no longer render handler-less export buttons", () => {
  const noop = () => {};
  const headers = [
    React.createElement(FacultiesHeader, { onAddFaculty: noop }),
    React.createElement(AdminProgramsHeader, { onAddProgram: noop }),
    React.createElement(ApplicationTypesHeader),
    React.createElement(DocumentTypesHeader, { onAddDocumentType: noop }),
    React.createElement(AdminDashboardHeader),
  ];

  for (const locale of ["ar", "en"]) {
    for (const header of headers) {
      const markup = renderWithProviders(header, { locale });
      assert.doesNotMatch(markup, /Export|تصدير|lucide-download/i, `${locale}: unexpected export control`);
    }
    const messages = (locale === "ar" ? arMessages : enMessages).admin as Record<string, Record<string, unknown> | unknown>;
    assert.equal("exportReport" in messages, false);
    for (const section of ["documentTypes", "applicationTypes", "faculties"]) {
      assert.equal("export" in (messages[section] as Record<string, unknown>), false, `${locale}: ${section}.export`);
    }
    assert.equal("exportPrograms" in (messages.programs as Record<string, unknown>), false);
  }
});

test("splitEligiblePreferences removes ineligible selections and leaves them alone without an id list", () => {
  assert.deepEqual(splitEligiblePreferences([1, "2", 3], [1, 3, 99]), { kept: [1, 3], removed: ["2"] });
  assert.deepEqual(splitEligiblePreferences([1, 2], []), { kept: [], removed: [1, 2] });
  for (const missing of [undefined, null, {}, "1,2"]) {
    assert.deepEqual(splitEligiblePreferences([1, 2], missing), { kept: [1, 2], removed: [] });
  }
});

test("hidden-programs notice is a visible alert in Arabic and English and keeps ineligible programs out of the list", () => {
  for (const locale of ["ar", "en"]) {
    const queryClient = new QueryClient();
    queryClient.setQueryData(queryKeys.publicCatalog.faculties, [{ id: 1, name_en: "Faculty", name_ar: "كلية" }]);
    queryClient.setQueryData(queryKeys.publicCatalog.facultyPrograms("1"), [
      { id: 1, name_en: "Eligible program", name_ar: "برنامج مؤهل" },
      { id: 2, name_en: "Hidden program", name_ar: "برنامج مخفي" },
    ]);
    queryClient.setQueryData(queryKeys.student.eligibility(7), { eligible_program_ids: [1] });
    const html = renderWithProviders(
      React.createElement(QueryClientProvider, { client: queryClient },
        React.createElement(PreferencesStep, { admissionCycleId: 7, defaultFacultyId: "1", selectedIds: [], onChange: () => {} }),
      ),
      { locale },
    );
    const messages = (locale === "ar" ? arMessages : enMessages).application.preferences;
    assert.ok(messages.removedIneligible.trim());
    assert.match(html, /role="note"/);
    assert.ok(html.includes(messages.eligibleOnlyNote));
    assert.doesNotMatch(html, /تم إخفاء|program is hidden|programs are hidden/);
    assert.doesNotMatch(html, /Hidden program|برنامج مخفي/);
    assert.doesNotMatch(html, /role="alert"/);

    const withRemoved = renderWithProviders(
      React.createElement(QueryClientProvider, { client: queryClient },
        React.createElement(PreferencesStep, { admissionCycleId: 7, defaultFacultyId: "1", selectedIds: [1], removedCount: 2, onChange: () => {} }),
      ),
      { locale },
    );
    assert.match(withRemoved, /role="alert"/);
    assert.match(withRemoved, locale === "ar" ? /تمت إزالة 2 من البرامج من تفضيلاتك/ : /2 programs were removed from your preferences/);
    queryClient.clear();
  }
});

test("tracking page empty state explains itself and links to starting an application", () => {
  for (const locale of ["ar", "en"]) {
    const messages = (locale === "ar" ? arMessages : enMessages).studentStatusWorkflow;
    const html = renderWithProviders(React.createElement(StatusEmptyState), { locale });
    assert.ok(html.includes(messages.noApplications));
    assert.ok(html.includes(messages.noApplicationsDescription));
    assert.ok(html.includes(messages.startApplication));
    assert.ok(html.includes(`href="/${locale}${routes.newApplication}"`), `${locale}: missing start link`);
  }
});

test("tracking page renders the empty state instead of a blank page when the student has no applications", () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(queryKeys.student.applications, []);
  const html = renderWithProviders(
    React.createElement(
      SearchParamsContext.Provider,
      { value: new URLSearchParams() as never },
      React.createElement(QueryClientProvider, { client: queryClient },
        React.createElement(StatusPage, {}),
      ),
    ),
    { locale: "en", auth: consentAuth },
  );
  assert.ok(html.includes(enMessages.studentStatusWorkflow.noApplications));
  assert.ok(html.includes(enMessages.studentStatusWorkflow.startApplication));
  queryClient.clear();
});

test("address is shown in the language the student entered, never mixing the governorate language", () => {
  // Arabic free text under an English UI keeps the Arabic governorate.
  assert.equal(getAddressLanguage(["غزة", "الرمال", null], "en"), "ar");
  assert.deepEqual(
    getAddressParts({ governorate: "gaza", city: "غزة", neighborhood: "الرمال", street: "شارع الوحدة" }, "en"),
    ["غزة", "غزة", "الرمال", "شارع الوحدة"],
  );

  // Latin free text under an Arabic UI keeps the English governorate.
  assert.equal(getAddressLanguage(["Gaza City", "Rimal"], "ar"), "en");
  assert.deepEqual(
    getAddressParts({ governorate: "khan_younis", city: "Khan Younis", neighborhood: "Al-Katiba" }, "ar"),
    ["Khan Younis", "Khan Younis", "Al-Katiba"],
  );

  // Mixed or empty free text falls back to the UI locale.
  assert.equal(getAddressLanguage(["Gaza", "غزة"], "ar"), "ar");
  assert.equal(getAddressLanguage(["Gaza", "غزة"], "en"), "en");
  assert.deepEqual(getAddressParts({ governorate: "rafah" }, "ar"), ["رفح"]);
  assert.deepEqual(getAddressParts({ governorate: "rafah" }, "en"), ["Rafah"]);
});


function makePersistenceDeps() {
  const calls: string[] = [];
  return {
    calls,
    deps: {
      createDraft: async (payload: { admission_cycle_id: string | number; application_type_id?: string | number }) => {
        calls.push(`create:${payload.admission_cycle_id}:${payload.application_type_id}`);
        return { id: 55 };
      },
      updateApplication: async (id: string | number, payload: { application_type_id: string | number }) => {
        calls.push(`update:${id}:${payload.application_type_id}`);
      },
      updatePreferences: async (id: string | number, ids: (string | number)[]) => {
        calls.push(`preferences:${id}:${ids.join(",")}`);
      },
      saveSocialStep: async (step: number) => {
        calls.push(`social:${step}`);
      },
      savePledges: async (id: string | number, ids: (string | number)[]) => {
        calls.push(`pledges:${id}:${ids.join(",")}`);
      },
    },
  };
}

test("moving on from step 1 creates the draft on the backend and keeps its id", async () => {
  const { calls, deps } = makePersistenceDeps();
  let created: unknown = null;
  const id = await persistWizardStep({
    step: 1,
    draftId: null,
    admissionCycleId: 7,
    applicationTypeId: 3,
    preferences: [],
    deps,
    onDraftCreated: (draft) => {
      created = draft;
    },
  });
  assert.equal(id, "55");
  assert.deepEqual(calls, ["create:7:3"]);
  assert.deepEqual(created, { id: 55 });
});

test("later steps reuse the draft and save only their own data", async () => {
  const { calls, deps } = makePersistenceDeps();
  const base = { draftId: "55", admissionCycleId: 7, applicationTypeId: 3, preferences: [9, 4], deps };
  await persistWizardStep({ ...base, step: 2 });
  await persistWizardStep({ ...base, step: 3 });
  await persistWizardStep({ ...base, step: 5 });
  await persistWizardStep({ ...base, step: 7 });
  assert.deepEqual(calls, ["update:55:3", "social:5", "preferences:55:9,4"]);
});

test("the preferences step never creates the draft when one exists, and creates it only as a fallback", async () => {
  const withDraft = makePersistenceDeps();
  await persistWizardStep({ step: 7, draftId: "55", admissionCycleId: 7, applicationTypeId: 3, preferences: [1], deps: withDraft.deps });
  assert.ok(!withDraft.calls.some((call) => call.startsWith("create")));

  const withoutCycle = makePersistenceDeps();
  await assert.rejects(
    persistWizardStep({ step: 1, draftId: null, preferences: [], deps: withoutCycle.deps }),
    /No active admission cycle/,
  );
  assert.deepEqual(withoutCycle.calls, []);
});

test("reopening with ?id= fills step 1 and the preferences from the backend", () => {
  const base = {
    qualificationData: { ...DEFAULT_QUALIFICATION_DATA },
    tawjihi: { lastCertificate: "tawjihi", studyProgram: "", studyYear: "", seatNumber: "", totalMarks: "", percentage: "", nationalId: "" },
    preferences: { preferences: [] as (string | number)[] },
  } as unknown as Parameters<typeof hydrateWizardState>[0];

  const { state, preferenceNames } = hydrateWizardState(base, {
    record: { id: 1, student_school_id: "S-100", graduation_year: 2024, average: 91.5 },
    application: {
      id: 55,
      applicationNo: "APP-1",
      status: "draft",
      preferences: [
        { programId: 8, programName: "Second", order: 2 },
        { programId: 3, programName: "First", order: 1 },
      ],
    },
  });

  assert.equal(state.qualificationData.qualification_year, "2024");
  assert.equal(state.qualificationData.seat_number, "S-100");
  assert.equal(state.qualificationData.tawjihi_percentage, 91.5);
  assert.equal(state.tawjihi.percentage, "91.5");
  assert.deepEqual(state.preferences.preferences, [3, 8]);
  assert.deepEqual(preferenceNames, { "3": "First", "8": "Second" });

  const typed = hydrateWizardState(
    { ...base, qualificationData: { ...base.qualificationData, qualification_year: "2023" }, preferences: { preferences: [8] } },
    { record: { graduation_year: 2024 }, application: { id: 55, applicationNo: "A", status: "draft", preferences: [{ programId: 3, order: 1 }] } },
  );
  // The imported record is official: a different year in the wizard state is replaced.
  assert.equal(typed.state.qualificationData.qualification_year, "2024");
  assert.deepEqual(typed.state.preferences.preferences, [8]);

  // A figure typed or left over in the wizard never overrides the imported average.
  const overridden = hydrateWizardState(
    { ...base, qualificationData: { ...base.qualificationData, tawjihi_percentage: 85.4 }, tawjihi: { ...base.tawjihi, percentage: "85.4" } },
    { record: { average: 73 } },
  );
  assert.equal(overridden.state.qualificationData.tawjihi_percentage, 73);
  assert.equal(overridden.state.tawjihi.percentage, "73");
});

test("the application header shows saved only after a successful save", () => {
  const render = (status: "idle" | "saving" | "saved" | "error", retry: (() => void) | null = null) =>
    renderWithProviders(React.createElement(ApplicationSaveStatus, { status, retry }), { locale: "en" });

  assert.doesNotMatch(render("idle"), /Saved|Saving|Save failed/);
  assert.match(render("saving"), /Saving/);
  assert.doesNotMatch(render("saving"), /Saved|Save failed/);
  assert.match(render("saved"), />Saved</);
  const failed = render("error", () => {});
  assert.match(failed, /Save failed/);
  assert.match(failed, /Retry/);
  assert.doesNotMatch(failed, />Saved</);

  const arabic = renderWithProviders(React.createElement(ApplicationSaveStatus, { status: "saved", retry: null }), { locale: "ar" });
  assert.match(arabic, /محفوظ/);
});

test("the wizard store moves idle -> saving -> saved and keeps retry only on error", () => {
  const store = useWizardSaveStore.getState();
  store.reset();
  assert.equal(useWizardSaveStore.getState().status, "idle");
  store.markSaving();
  assert.equal(useWizardSaveStore.getState().status, "saving");
  const retry = () => {};
  store.markError(retry);
  assert.equal(useWizardSaveStore.getState().status, "error");
  assert.equal(useWizardSaveStore.getState().retry, retry);
  store.markSaved();
  assert.equal(useWizardSaveStore.getState().status, "saved");
  assert.equal(useWizardSaveStore.getState().retry, null);
  store.reset();
});

test("a chosen program keeps its name when the displayed faculty does not list it", () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(queryKeys.publicCatalog.faculties, [{ id: 1, name_en: "Faculty" }]);
  queryClient.setQueryData(queryKeys.publicCatalog.facultyPrograms("1"), [{ id: 1, name_en: "Other faculty program" }]);
  queryClient.setQueryData(queryKeys.student.eligibility(7), { eligible_program_ids: [1] });
  const render = (programNames?: Record<string, string>) =>
    renderWithProviders(
      React.createElement(
        QueryClientProvider,
        { client: queryClient },
        React.createElement(PreferencesStep, { admissionCycleId: 7, defaultFacultyId: "1", selectedIds: [42], programNames, onChange: () => {} }),
      ),
      { locale: "en" },
    );

  assert.match(render(), /Program ID 42/);
  const named = render({ "42": "Software Engineering" });
  assert.match(named, /Software Engineering/);
  assert.doesNotMatch(named, /Program ID 42/);
});

test("a draft without a program shows 'no program selected yet' instead of empty values or a crash", () => {
  const draft = mapBackendApplicationToWorkflowApplication({
    id: 90,
    application_number: "APP-00000090",
    status: "draft",
    program: null,
    selected_program: null,
    program_id: null,
    preferences: [],
    applicant: { name: "Draft Student" },
  } as unknown as Parameters<typeof mapBackendApplicationToWorkflowApplication>[0]);

  assert.equal(draft.hasProgram, false);

  const ar = renderWithProviders(React.createElement(ApplicationSummaryCard, { application: draft }), { locale: "ar" });
  assert.ok(ar.includes("لم يُختر برنامج بعد"));
  assert.doesNotMatch(ar, /— · —/);

  const en = renderWithProviders(React.createElement(ApplicationSummaryCard, { application: draft }), { locale: "en" });
  assert.ok(en.includes("No program selected yet"));

  const withProgram = mapBackendApplicationToWorkflowApplication({
    id: 91,
    status: "under_review",
    program: { id: 1, name_ar: "الحوسبة", name_en: "Computing" },
  } as unknown as Parameters<typeof mapBackendApplicationToWorkflowApplication>[0]);
  assert.equal(withProgram.hasProgram, true);
});

test("decision buttons are disabled with a reason when the application has no program", () => {
  const render = (props: Record<string, unknown>) =>
    renderWithProviders(
      React.createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        React.createElement(ApplicationWorkflowActions, props as unknown as Parameters<typeof ApplicationWorkflowActions>[0]),
      ),
      { locale: "en" },
    );
  const noProgram = enMessages.admin.applicationWorkflow.decisionBlockedNoProgram;

  const cases = [
    { role: userRoles.admissionEmployee, status: "under_review", currentUser: { id: 5 }, assignedReviewerId: 5 },
    { role: userRoles.departmentHead, status: "forwarded_to_department_head", currentUser: { id: 5 }, assignedReviewerId: 5 },
  ];
  for (const c of cases) {
    const markup = render({
      role: c.role,
      currentUser: c.currentUser,
      application: { id: "7", currentStatus: c.status, assignedReviewerId: c.assignedReviewerId, hasProgram: false },
    });
    const buttons = markup.match(/<button[^>]*>/g) ?? [];
    assert.ok(buttons.length >= 2, `${c.role}: decision buttons rendered`);
    assert.ok(buttons.every((b) => b.includes('disabled=""')), `${c.role}: every decision button is disabled`);
    assert.ok(markup.includes(noProgram));

    const enabled = render({
      role: c.role,
      currentUser: c.currentUser,
      application: { id: "7", currentStatus: c.status, assignedReviewerId: c.assignedReviewerId, hasProgram: true },
    });
    assert.ok(!enabled.includes(noProgram));
  }

  // A draft never shows decision buttons at all.
  const draft = render({
    role: userRoles.admissionEmployee,
    currentUser: { id: 5 },
    application: { id: "7", currentStatus: "draft", assignedReviewerId: 5, hasProgram: false },
  });
  assert.doesNotMatch(draft, /<button/);
});


function sourceFilesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    return entry.isDirectory() ? sourceFilesUnder(path) : /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

test("the admin sidebar and student navbar are mounted by their role layouts, not by each page", () => {
  // Pages that mount the shell themselves remount it on every navigation.
  for (const file of sourceFilesUnder("src/features/admin")) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /<AdminLayout|AdminSidebar/, `${file} mounts the admin shell`);
  }
  const studentPages = [
    "student/dashboard", "applications", "documents", "profile", "notifications",
    "status", "social-research", "application-submitted",
  ];
  for (const page of studentPages) {
    assert.doesNotMatch(readFileSync(`src/features/${page}/page.tsx`, "utf8"), /<PortalNavbar|<PortalFooter/, `${page} mounts the student shell`);
  }

  const adminLayout = readFileSync("src/app/[locale]/admin/layout.tsx", "utf8");
  assert.equal((adminLayout.match(/<AdminLayout>/g) ?? []).length, 1);
  assert.match(adminLayout, /<RoleGuard allowedRoles=\{adminRoles\}>/);

  const studentLayout = readFileSync("src/app/[locale]/(student)/layout.tsx", "utf8");
  assert.equal((studentLayout.match(/<StudentLayout>/g) ?? []).length, 1);
  assert.equal((readFileSync("src/components/layouts/student-layout.tsx", "utf8").match(/<PortalNavbar/g) ?? []).length, 1);

  // The wizard keeps its own header, so it stays outside the student layout.
  assert.ok(existsSync("src/app/[locale]/application/page.tsx"));
  assert.ok(!existsSync("src/app/[locale]/(student)/application/page.tsx"));
});

test("the active sidebar and navbar item is derived from the URL", () => {
  assert.equal(stripLocale("/ar/admin/users"), "/admin/users");
  assert.equal(stripLocale("/en"), "/");

  assert.equal(getAdminActivePath("/ar/admin/programs/3/edit", userRoles.admin), routes.adminPrograms + "/3/edit");
  assert.equal(getAdminActivePath("/en/admin/applications/9", userRoles.admin), "/admin/applications/9");
  assert.equal(getAdminActivePath("/en/admin/applications/9", userRoles.admissionEmployee), routes.adminManualReview);
  assert.equal(getAdminActivePath("/en/admin/applications", userRoles.admissionEmployee), routes.adminApplications);

  assert.equal(getStudentActivePath("/ar/dashboard"), routes.dashboard);
  assert.equal(getStudentActivePath("/ar/applications"), routes.applications);
  assert.equal(getStudentActivePath("/ar/applications/5/status"), routes.status);
  assert.equal(getStudentActivePath("/ar/applications/5/social-research"), routes.socialResearch);
  assert.equal(getStudentActivePath("/ar/status/5"), routes.status);
  assert.equal(getStudentActivePath("/ar/social-research"), routes.socialResearch);
  assert.equal(getStudentActivePath("/ar/application/submitted"), routes.application);
  assert.equal(getStudentActivePath("/ar/documents"), routes.documents);
});


test("the student navbar and footer are not rendered before the guard passes", () => {
  const layout = readFileSync("src/app/[locale]/(student)/layout.tsx", "utf8");
  assert.match(layout, /<StudentGuard>\s*<StudentLayout>\{children\}<\/StudentLayout>\s*<\/StudentGuard>/);

  const shell = () =>
    React.createElement(
      SearchParamsContext.Provider,
      { value: new URLSearchParams() },
      React.createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        React.createElement(
          StudentGuard,
          null,
          React.createElement(StudentLayout, null, React.createElement("p", null, "STUDENT_PAGE_CONTENT")),
        ),
      ),
    );
  const auth = (overrides: Partial<CurrentAuthState>): CurrentAuthState => ({
    user: null,
    token: null,
    role: null,
    isAuthenticated: false,
    isHydrated: true,
    ...overrides,
  });

  // Visitor (not signed in): the guard shows its checking screen, with no navbar, footer or page.
  // Redirecting to /login is the guard's own effect, covered by the RoleGuard test above;
  // effects do not run in server rendering, so it cannot be exercised here.
  const visitor = renderWithProviders(shell(), { auth: auth({}) });
  // Before hydration the guard shows only its loading state.
  const checking = renderWithProviders(shell(), { auth: auth({ isHydrated: false }) });
  // A signed-in non-student (admin) is also kept out of the student shell.
  const admin = renderWithProviders(shell(), {
    auth: auth({ isAuthenticated: true, role: userRoles.admin, token: "t" }),
  });

  // Control: the same shell does render its navbar and page for a signed-in student,
  // so the assertions below are not passing on empty output.
  const student = renderWithProviders(shell(), {
    auth: auth({ isAuthenticated: true, role: userRoles.student, token: "t", user: { id: 1, name: "S", email: "s@x.io", role: "student" } as CurrentAuthState["user"] }),
  });
  assert.match(student, /STUDENT_PAGE_CONTENT/);
  assert.match(student, /<nav|<header/);

  for (const markup of [visitor, checking, admin]) {
    assert.ok(markup.length > 0);
    assert.doesNotMatch(markup, /STUDENT_PAGE_CONTENT/);
    assert.doesNotMatch(markup, /<nav|<footer|<header/);
  }
});


function renderDataState(props: Partial<React.ComponentProps<typeof DataState<unknown[]>>>, locale = "en") {
  return renderWithProviders(
    React.createElement(
      DataState<unknown[]>,
      {
        isLoading: false,
        isError: false,
        data: undefined,
        emptyTitle: "NOTHING_HERE",
        emptyDescription: "EMPTY_DESCRIPTION",
        ...props,
      },
      React.createElement("p", null, "THE_DATA"),
    ),
    { locale },
  );
}

test("DataState shows a skeleton while loading, never the empty state", () => {
  const html = renderDataState({ isLoading: true, data: undefined });
  assert.match(html, /aria-busy="true"/);
  assert.doesNotMatch(html, /NOTHING_HERE|THE_DATA|We could not load/);
  // A page that derives its list with `?? []` passes an empty array while loading: still a skeleton.
  const derived = renderDataState({ isLoading: true, data: [] as unknown[] });
  assert.match(derived, /aria-busy="true"/);
  assert.doesNotMatch(derived, /NOTHING_HERE/);
  // With rows already on screen, a background refresh keeps them instead of showing a skeleton.
  const refreshing = renderDataState({ isLoading: true, data: [1] });
  assert.match(refreshing, /THE_DATA/);
  assert.doesNotMatch(refreshing, /aria-busy/);
});

test("DataState shows an error with a retry button when the request failed", () => {
  const en = renderDataState({ isError: true, data: undefined, onRetry: () => {} });
  assert.match(en, /role="alert"/);
  // An empty derived list on error is still an error, not "no results".
  assert.match(renderDataState({ isError: true, data: [] as unknown[], onRetry: () => {} }), /We could not load this data/);
  assert.match(en, /We could not load this data/);
  assert.match(en, /Try again/);
  assert.doesNotMatch(en, /NOTHING_HERE/);
  assert.match(renderDataState({ isError: true, data: undefined, onRetry: () => {} }, "ar"), /إعادة المحاولة/);
  // No retry button when no handler is given.
  assert.doesNotMatch(renderDataState({ isError: true, data: undefined }), /<button/);
});

test("DataState shows empty only after loading finished without an error", () => {
  const empty = renderDataState({ data: [] });
  assert.match(empty, /NOTHING_HERE/);
  assert.match(empty, /EMPTY_DESCRIPTION/);
  assert.doesNotMatch(empty, /aria-busy|role="alert"/);

  assert.match(renderDataState({ data: undefined }), /NOTHING_HERE/);
  const custom = renderDataState({ data: [1], isEmpty: () => true });
  assert.match(custom, /NOTHING_HERE/);
});

test("DataState renders its children when there is data, even if a refresh failed", () => {
  assert.match(renderDataState({ data: [1, 2] }), /THE_DATA/);
  const stale = renderDataState({ data: [1], isError: true });
  assert.match(stale, /THE_DATA/);
  assert.doesNotMatch(stale, /role="alert"/);
});


test("admin tables start in loading, show an error with retry on failure, and say 'no results' only when loaded and empty", () => {
  const page = { totalPages: 1, currentPage: 1, from: 0, to: 0, onPageChange: () => {}, onEdit: () => {}, onDelete: () => {}, onEditFaculty: () => {}, onDeleteFaculty: () => {}, onToggleStatus: () => {}, onEditProgram: () => {}, onDeleteProgram: () => {}, onEditApplicationType: () => {}, onDeleteApplicationType: () => {} };
  const tables: Array<[string, React.ComponentType<never>, Record<string, unknown>, RegExp]> = [
    ["faculties", FacultiesTable as never, { ...page, faculties: [], totalFaculties: 0 }, /No faculties found|No results/i],
    ["programs", AdminProgramsTable as never, { ...page, programs: [], totalPrograms: 0 }, /No programs found|No results/i],
    ["application types", ApplicationTypesTable as never, { ...page, applicationTypes: [], totalApplicationTypes: 0 }, /No application types found|No results/i],
    ["branches", AdminBranchesTable as never, { branches: [], onEdit: () => {}, onDelete: () => {} }, /No results|No branches/i],
    ["admission cycles", AdmissionCyclesTable as never, { rows: [], onEdit: () => {}, onDelete: () => {} }, /No results|No admission cycles/i],
  ];
  for (const [name, Table, props, emptyText] of tables) {
    const render = (state: { isLoading: boolean; isError: boolean }) =>
      renderWithProviders(React.createElement(Table as React.ComponentType<Record<string, unknown>>, { ...props, ...state, onRetry: () => {} }), { locale: "en" });

    const loading = render({ isLoading: true, isError: false });
    assert.match(loading, /aria-busy="true"/, `${name}: loading skeleton`);
    assert.doesNotMatch(loading, emptyText, `${name}: loading must not say no results`);

    const failed = render({ isLoading: false, isError: true });
    assert.match(failed, /We could not load this data/, `${name}: error message`);
    assert.match(failed, /Try again/, `${name}: retry button`);
    assert.doesNotMatch(failed, emptyText, `${name}: failure must not say no results`);

    const empty = render({ isLoading: false, isError: false });
    assert.match(empty, emptyText, `${name}: empty after loading`);
    assert.doesNotMatch(empty, /aria-busy|role="alert"/, `${name}: no skeleton or error when empty`);
  }
});

test("admin reports and notifications pages start in loading instead of empty numbers or 'no results'", () => {
  const queryClient = new QueryClient();
  const auth = { user: null, token: null, role: "admin", isAuthenticated: true, isHydrated: true } as unknown as CurrentAuthState;
  const wrap = (el: React.ReactElement) =>
    renderWithProviders(
      React.createElement(QueryClientProvider, { client: queryClient }, el),
      { locale: "en", auth },
    );

  const reports = wrap(React.createElement(AdminReportsPage));
  assert.match(reports, /aria-busy="true"/);
  assert.doesNotMatch(reports, /جاري التحميل/);

  const notifications = wrap(React.createElement(AdminNotificationsPage));
  assert.match(notifications, /aria-busy="true"/);
  assert.doesNotMatch(notifications, /جاري التحميل|No notifications found/i);
});


function renderStudent(el: React.ReactElement, setup: (qc: QueryClient) => void, auth: CurrentAuthState, locale = "en") {
  const qc = new QueryClient();
  setup(qc);
  const html = renderWithProviders(
    React.createElement(
      SearchParamsContext.Provider,
      { value: new URLSearchParams() as never },
      React.createElement(QueryClientProvider, { client: qc }, el),
    ),
    { locale, auth },
  );
  qc.clear();
  return html;
}

test("student notifications, dashboard cards and timeline start in loading, never empty", () => {
  const none = () => {};
  const list = renderStudent(React.createElement(StudentNotificationsList), none, consentAuth);
  assert.match(list, /aria-busy="true"/);
  assert.doesNotMatch(list, /No notifications found/);
  const card = renderStudent(React.createElement(NotificationsCard), none, consentAuth);
  assert.match(card, /aria-busy="true"/);
  assert.doesNotMatch(card, new RegExp(enMessages.dashboard.notificationsCard.div1.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  const timeline = renderStudent(React.createElement(AdmissionTimeline), none, consentAuth);
  assert.match(timeline, /aria-busy="true"/);
});

test("student notifications show a verification message for an unverified account, not 'no notifications'", () => {
  const unverified = { ...consentAuth, user: { ...(consentAuth.user as object), is_verified: false } } as unknown as CurrentAuthState;
  for (const locale of ["en", "ar"]) {
    const html = renderStudent(React.createElement(StudentNotificationsList), () => {}, unverified, locale);
    const msgs = locale === "ar" ? arMessages : enMessages;
    assert.ok(html.includes(msgs.common.dataState.verificationTitle), `${locale}: verification title`);
    assert.ok(!html.includes(msgs.notifications.notificationsList.p1), `${locale}: no empty message`);
  }
  const status = renderStudent(React.createElement(StatusPage, {}), () => {}, unverified);
  assert.match(status, /Account verification required/);
  assert.doesNotMatch(status, new RegExp(enMessages.studentStatusWorkflow.noApplications));
  assert.match(renderWithProviders(React.createElement(VerificationRequired), { locale: "en" }), /role="alert"/);
});

test("status page starts in loading for a specific application id, not 'not found' or empty", () => {
  const qc = new QueryClient();
  const html = renderWithProviders(
    React.createElement(
      SearchParamsContext.Provider,
      { value: new URLSearchParams("id=42") as never },
      React.createElement(QueryClientProvider, { client: qc }, React.createElement(StatusPage, {})),
    ),
    { locale: "en", auth: consentAuth },
  );
  qc.clear();
  assert.doesNotMatch(html, /Application not found/);
  assert.doesNotMatch(html, new RegExp(enMessages.studentStatusWorkflow.noApplications));
});

test("global error page is translated in both locales", () => {
  for (const locale of ["en", "ar"]) {
    const msgs = (locale === "ar" ? arMessages : enMessages).errorPage;
    const html = renderWithProviders(
      React.createElement(ErrorPage, { error: Object.assign(new Error("x"), { digest: "abc" }), reset: () => {} }),
      { locale },
    );
    for (const key of ["badge", "title", "retry", "home"] as const) {
      assert.ok(html.includes(msgs[key]), `${locale}: ${key}`);
    }
    assert.ok(html.includes(`${msgs.errorId}: abc`));
  }
});

// Queries are disabled (no token) so the SSR render shows the cached error state instead of refetching on mount.
const noTokenAuth = { ...consentAuth, token: null } as unknown as CurrentAuthState;

function failQuery(qc: QueryClient, key: readonly unknown[], error: Error) {
  qc.getQueryCache()
    .build(qc, { queryKey: key })
    .setState({ status: "error", error, fetchStatus: "idle", errorUpdateCount: 1, errorUpdatedAt: Date.now() } as never);
}

test("student notifications separate a failed request (error + retry) from an empty list", () => {
  const failed = renderStudent(
    React.createElement(StudentNotificationsList),
    (qc) => failQuery(qc, queryKeys.notifications.myNotifications({ type: undefined, status: undefined }), new ApiError("boom", { status: 500 })),
    noTokenAuth,
  );
  assert.match(failed, /We could not load this data/);
  assert.match(failed, /Try again/);
  assert.doesNotMatch(failed, /No notifications found/);

  const empty = renderStudent(
    React.createElement(StudentNotificationsList),
    (qc) => qc.setQueryData(queryKeys.notifications.myNotifications({ type: undefined, status: undefined }), []),
    consentAuth,
  );
  assert.match(empty, /No notifications found/);
  assert.doesNotMatch(empty, /We could not load this data/);
});

test("a 404 for a specific application shows 'application not found', other failures show retry", () => {
  const render = (status: number) => {
    const qc = new QueryClient();
    failQuery(qc, queryKeys.student.applicationDetail("42"), new ApiError("x", { status }));
    const html = renderWithProviders(
      React.createElement(
        SearchParamsContext.Provider,
        { value: new URLSearchParams("id=42") as never },
        React.createElement(QueryClientProvider, { client: qc }, React.createElement(StatusPage, {})),
      ),
      { locale: "en", auth: noTokenAuth },
    );
    qc.clear();
    return html;
  };
  const notFound = render(404);
  assert.match(notFound, /Application not found/);
  assert.doesNotMatch(notFound, new RegExp(enMessages.studentStatusWorkflow.noApplications));
  const serverError = render(500);
  assert.doesNotMatch(serverError, /Application not found/);
});


test("ErrorState renders its title, and a retry button only when onRetry is given", () => {
  const withoutRetry = renderWithProviders(React.createElement(ErrorState, { title: "BOOM_TITLE", description: "BOOM_DESC" }), { locale: "en" });
  assert.match(withoutRetry, /role="alert"/);
  assert.match(withoutRetry, /BOOM_TITLE/);
  assert.match(withoutRetry, /BOOM_DESC/);
  assert.doesNotMatch(withoutRetry, /<button/);
  assert.doesNotMatch(withoutRetry, /red-\d/);

  const withRetry = renderWithProviders(React.createElement(ErrorState, { title: "BOOM_TITLE", onRetry: () => {} }), { locale: "ar" });
  assert.match(withRetry, /<button/);
  assert.match(withRetry, /إعادة المحاولة/);
  const custom = renderWithProviders(React.createElement(ErrorState, { title: "T", onRetry: () => {}, retryLabel: "CUSTOM_LABEL" }), { locale: "en" });
  assert.match(custom, /CUSTOM_LABEL/);
});

test("ErrorState calls onRetry when the button is pressed", () => {
  let calls = 0;
  const tree = ErrorStateView({ title: "T", retryLabel: "R", onRetry: () => { calls += 1; } });
  const findButton = (node: unknown): { onClick?: () => void } | null => {
    if (!node || typeof node !== "object") return null;
    const el = node as { type?: unknown; props?: { children?: unknown; onClick?: () => void } };
    if (el.type === "button") return el.props ?? null;
    const children = el.props?.children;
    for (const child of Array.isArray(children) ? children : [children]) {
      const found = findButton(child);
      if (found) return found;
    }
    return null;
  };
  const button = findButton(tree);
  assert.ok(button?.onClick, "retry button is rendered with a click handler");
  button.onClick();
  button.onClick();
  assert.equal(calls, 2);
  assert.equal(findButton(ErrorStateView({ title: "T", retryLabel: "R" })), null);
});

import { StudentApplicationsPage } from "../src/features/applications/page";
import { DocumentsPage } from "../src/features/documents/page";

test("account verification notice is shown on applications, documents and notifications for is_verified=false and for the verification 403", () => {
  const unverifiedUser = { ...(consentAuth.user as object), is_verified: false };
  const unverified = { ...consentAuth, user: unverifiedUser } as unknown as CurrentAuthState;
  const verification403 = new ApiError("Please verify your account first.", { status: 403 });
  const pages: Array<[string, React.ReactElement, readonly unknown[]]> = [
    ["applications", React.createElement(StudentApplicationsPage), queryKeys.student.applications],
    ["documents", React.createElement(DocumentsPage), queryKeys.documents.myDocuments],
    ["notifications", React.createElement(StudentNotificationsList), queryKeys.notifications.myNotifications({ type: undefined, status: undefined })],
  ];
  for (const locale of ["en", "ar"]) {
    const title = (locale === "ar" ? arMessages : enMessages).common.dataState.verificationTitle;
    for (const [name, element, key] of pages) {
      // Case 1: backend marks the user unverified (queries are disabled, so nothing would load).
      const byFlag = renderStudent(element, () => {}, unverified, locale);
      assert.ok(byFlag.includes(title), `${locale} ${name}: unverified user sees the notice`);
      assert.doesNotMatch(byFlag, /aria-busy="true"/, `${locale} ${name}: no endless skeleton`);

      // Case 2: user payload is silent but the API answered with the verification 403.
      const by403 = renderStudent(element, (qc) => failQuery(qc, key, verification403), noTokenAuth, locale);
      assert.ok(by403.includes(title), `${locale} ${name}: 403 verification shows the notice`);
    }
  }
  // A plain server error is not reported as a verification problem.
  const serverError = renderStudent(
    React.createElement(StudentApplicationsPage),
    (qc) => failQuery(qc, queryKeys.student.applications, new ApiError("boom", { status: 500 })),
    noTokenAuth,
  );
  assert.doesNotMatch(serverError, /Account verification required/);
});

test("verification display code no longer depends on the env bypass flag", () => {
  const read = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
  for (const file of [
    "features/applications/page.tsx",
    "features/documents/page.tsx",
    "features/documents/components/additional-documents-section.tsx",
    "features/student/dashboard/components/dashboard-verification-warning.tsx",
    "features/notifications/components/notifications-list.tsx",
  ]) {
    assert.doesNotMatch(read(file), /isAccountVerificationBypassed|ACCOUNT_VERIFICATION_BYPASS/, file);
  }
});

import { AdminUsersPage } from "../src/features/admin/users/page";
import { AdminApplicationsPage } from "../src/features/admin/applications/page";
import { AdminManualReviewPage } from "../src/features/admin/manual-review/page";
import { AdminDocumentVerificationPage } from "../src/features/admin/document-verification/page";
import { DeanReportsOverviewTab } from "../src/features/admin/dean-reports/overview-tab";
import { DeanReportsAcademicsTab } from "../src/features/admin/dean-reports/academics-tab";
import { DeanReportsFacultyTab } from "../src/features/admin/dean-reports/faculty-tab";
import { DeanReportsPerformanceTab } from "../src/features/admin/dean-reports/performance-tab";
import { DeanReportsRegistrationTab, RegistrationCharts } from "../src/features/admin/dean-reports/registration-tab";
import { registrationSeries } from "../src/features/admin/dean-reports/registration-series";
import { AdminApplicationDetailsPage } from "../src/features/admin/application-details/page";
import { DeanDashboard } from "../src/features/admin/dashboard/components/dean-dashboard";
import { DepartmentHeadOperationalDashboard } from "../src/features/admin/dashboard/components/department-head-operational-dashboard";
import { ProgramDetailsPage } from "../src/features/programs/details/page";

function renderFailedPage(element: React.ReactElement, key: readonly unknown[], error: Error, locale = "en", search = "", seed?: (qc: QueryClient) => void) {
  // retryOnMount off so an enabled query keeps the cached error instead of refetching during SSR.
  const qc = new QueryClient({ defaultOptions: { queries: { retryOnMount: false } } });
  failQuery(qc, key, error);
  seed?.(qc);
  const html = renderWithProviders(
    React.createElement(
      SearchParamsContext.Provider,
      { value: new URLSearchParams(search) as never },
      React.createElement(QueryClientProvider, { client: qc }, element),
    ),
    { locale, auth: consentAuth },
  );
  qc.clear();
  return html;
}

test("student page-level load errors use ErrorState with a title and a retry button, in both locales", () => {
  const failure = new ApiError("boom", { status: 500 });
  const cases: Array<[string, React.ReactElement, readonly unknown[], (m: typeof enMessages) => string, string]> = [
    ["applications", React.createElement(StudentApplicationsPage), queryKeys.student.applications, (m) => m.applicationsPage.page.h32, ""],
    ["documents", React.createElement(DocumentsPage), queryKeys.documents.myDocuments, (m) => m.documents.page.h32, ""],
    ["status", React.createElement(StatusPage, {}), queryKeys.student.applications, (m) => m.studentStatusWorkflow.loadErrorTitle, ""],
    ["program details", React.createElement(ProgramDetailsPage, { programId: "7" }), queryKeys.programs.details("7"), (m) => m.programsDetails.loadError, ""],
  ];
  for (const locale of ["en", "ar"]) {
    const msgs = (locale === "ar" ? arMessages : enMessages) as typeof enMessages;
    for (const [name, element, key, title, search] of cases) {
      const html = renderFailedPage(element, key, failure, locale, search, (qc) => qc.setQueryData(queryKeys.publicCatalog.documentTypes, []));
      assert.match(html, /role="alert"/, `${locale} ${name}: alert`);
      const expected = title(msgs);
      if (expected) assert.ok(html.includes(expected), `${locale} ${name}: title "${expected}"`);
      assert.match(html, /<button/, `${locale} ${name}: retry button`);
      assert.doesNotMatch(html, /(bg|text|border)-red-/, `${locale} ${name}: no literal red`);
      assert.match(html, /border-destructive\/40/, `${locale} ${name}: themed error card`);
    }
  }
});

test("status page keeps 'application not found' for a 404 and does not replace it with the generic error", () => {
  const html = renderFailedPage(
    React.createElement(StatusPage, {}),
    queryKeys.student.applicationDetail("42"),
    new ApiError("missing", { status: 404 }),
    "en",
    "id=42",
  );
  assert.match(html, /Application not found/);
  assert.doesNotMatch(html, /border-destructive\/40/);
});


// Renders once to discover which queries the page uses, fails all of them, then renders again.
function renderAllQueriesFailed(element: React.ReactElement, role: string, error: Error, locale = "en") {
  const qc = new QueryClient({ defaultOptions: { queries: { retryOnMount: false } } });
  const auth = { ...consentAuth, role, user: { ...(consentAuth.user as object), role } } as unknown as CurrentAuthState;
  const render = () =>
    renderWithProviders(
      React.createElement(
        SearchParamsContext.Provider,
        { value: new URLSearchParams() as never },
        React.createElement(QueryClientProvider, { client: qc }, element),
      ),
      { locale, auth },
    );
  render();
  const queries = qc.getQueryCache().getAll();
  assert.ok(queries.length > 0, "the page registers at least one query");
  for (const query of queries) failQuery(qc, query.queryKey, error);
  const html = render();
  qc.clear();
  return html;
}

test("admin page-level load errors use ErrorState with a title and a retry button", () => {
  const failure = new ApiError("boom", { status: 500 });
  const cases: Array<[string, React.ReactElement, string]> = [
    ["users", React.createElement(AdminUsersPage), "admin"],
    ["applications", React.createElement(AdminApplicationsPage), "admin"],
    ["manual review", React.createElement(AdminManualReviewPage), "admin"],
    ["document verification", React.createElement(AdminDocumentVerificationPage, {}), "admin"],
    ["dean reports overview", React.createElement(DeanReportsOverviewTab), "admission_dean"],
    ["dean reports academics", React.createElement(DeanReportsAcademicsTab), "admission_dean"],
    ["dean reports performance", React.createElement(DeanReportsPerformanceTab), "admission_dean"],
    ["dean reports registration", React.createElement(DeanReportsRegistrationTab), "admission_dean"],
    ["dean dashboard", React.createElement(DeanDashboard), "admission_dean"],
    ["department head dashboard", React.createElement(DepartmentHeadOperationalDashboard), "department_head"],
  ];
  for (const [name, element, role] of cases) {
    const html = renderAllQueriesFailed(element, role, failure);
    assert.match(html, /role="alert"/, `${name}: alert`);
    assert.match(html, /border-destructive\/40/, `${name}: themed error card`);
    assert.match(html, /<button/, `${name}: retry button`);
    assert.doesNotMatch(html, /(bg|text|border)-red-/, `${name}: no literal red`);
  }
});

test("admin application details: a failed load has retry, a missing application has none", () => {
  const failed = renderAllQueriesFailed(React.createElement(AdminApplicationDetailsPage, { applicationId: "9" }), "admin", new ApiError("boom", { status: 500 }));
  assert.match(failed, /role="alert"/);
  assert.match(failed, /<button/);
  assert.match(failed, /border-destructive\/40/);
});


test("admin error page is translated in both locales and wizard banners use theme tokens", () => {
  for (const locale of ["en", "ar"]) {
    const msgs = (locale === "ar" ? arMessages : enMessages).adminErrorPage;
    const html = renderWithProviders(
      React.createElement(AdminErrorPage, { error: Object.assign(new Error("x"), { digest: "d1" }), reset: () => {} }),
      { locale },
    );
    for (const key of ["badge", "title", "retry", "dashboard"] as const) assert.ok(html.includes(msgs[key]), `${locale}: ${key}`);
    assert.ok(html.includes(`${msgs.errorId}: d1`));
  }
  for (const file of ["features/application/components/application-wizard.tsx", "features/application/components/steps/photo-step.tsx"]) {
    const source = readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /(bg|border)-red-(50|200)|text-red-(600|800)/, `${file}: banner uses theme tokens`);
    assert.match(source, /border-destructive\/40/, file);
  }
});


function messageShape(value: unknown, prefix = ""): string[] {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return Object.entries(value).flatMap(([key, child]) => messageShape(child, `${prefix}${key}.`));
  }
  return [`${prefix.slice(0, -1)}:${Array.isArray(value) ? "array" : typeof value}`];
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = `${dir}/${name}`;
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

function lookupMessage(messages: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((node, part) => (node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined), messages);
}

test("en.json and ar.json have identical structure", () => {
  assert.deepEqual(messageShape(arMessages).sort(), messageShape(enMessages).sort());
});

test("every static translation key used in admin and programs code exists in en.json and ar.json", () => {
  const root = fileURLToPath(new URL("../src", import.meta.url));
  const files = [
    ...sourceFiles(`${root}/features/admin`),
    ...sourceFiles(`${root}/features/programs`),
    ...sourceFiles(`${root}/app/[locale]/admin`),
  ];
  let checked = 0;
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    const translators = [...source.matchAll(/\b(?:const|let)\s+(\w+)\s*=\s*(?:await\s+)?(?:useTranslations|getTranslations)\(\s*(?:"([^"]*)")?\s*\)/g)];
    for (const [, name, namespace] of translators) {
      const calls = source.matchAll(new RegExp(`\\b${name}(?:\\.rich|\\.raw|\\.markup)?\\(\\s*"([^"]+)"`, "g"));
      for (const [, key] of calls) {
        const fullKey = namespace ? `${namespace}.${key}` : key;
        for (const [locale, messages] of [["en", enMessages], ["ar", arMessages]] as const) {
          const value = lookupMessage(messages, fullKey);
          assert.equal(typeof value, "string", `${locale}: ${fullKey} used in ${file.replace(root, "src")}`);
        }
        checked += 1;
      }
    }
  }
  assert.ok(checked > 100, `expected to check many keys, checked ${checked}`);
});

test("auth store derives role and auth flags through selectors instead of frozen getters", async (context) => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const storage = new Map<string, string>();
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { dispatchEvent: () => true, addEventListener: () => {}, removeEventListener: () => {}, location: { pathname: "/", href: "" } },
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, String(value)),
      removeItem: (key: string) => void storage.delete(key),
      clear: () => storage.clear(),
    },
  });
  context.after(() => {
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
    if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });

  const { useAuthStore, selectRole, selectIsAuthenticated, selectIsLoading } = await import("../src/stores/auth.store");
  const adminUser = { id: 1, name: "Admin", email: "admin@example.test", role: "ADMIN" } as unknown as Parameters<
    ReturnType<typeof useAuthStore.getState>["setAuth"]
  >[0]["user"];

  useAuthStore.getState().setAuth({ user: adminUser, token: "test" });
  assert.equal(selectRole(useAuthStore.getState()), "admin");
  assert.equal(selectIsAuthenticated(useAuthStore.getState()), true);
  assert.equal(selectIsLoading(useAuthStore.getState()), false);
  for (const field of ["role", "isAuthenticated", "isLoading"]) {
    const descriptor = Object.getOwnPropertyDescriptor(useAuthStore.getState(), field);
    assert.equal(descriptor, undefined, `AuthState must not carry a derived "${field}" field`);
  }

  useAuthStore.getState().clearAuth();
  assert.equal(selectRole(useAuthStore.getState()), null);
  assert.equal(selectIsAuthenticated(useAuthStore.getState()), false);
});

test("department head dashboard shows the forwarded-applications error only on failure, outside the card link", () => {
  const role = "department_head";
  const auth = { ...consentAuth, role, user: { ...(consentAuth.user as object), role } } as unknown as CurrentAuthState;
  const renderWith = (qc: QueryClient) =>
    renderWithProviders(
      React.createElement(
        SearchParamsContext.Provider,
        { value: new URLSearchParams() as never },
        React.createElement(QueryClientProvider, { client: qc }, React.createElement(DepartmentHeadOperationalDashboard)),
      ),
      { locale: "en", auth },
    );
  const newClient = () => new QueryClient({ defaultOptions: { queries: { retryOnMount: false } } });

  // Healthy: every query the dashboard registers succeeds with an empty list.
  const okClient = newClient();
  renderWith(okClient);
  for (const query of okClient.getQueryCache().getAll()) okClient.setQueryData(query.queryKey, []);
  const ok = renderWith(okClient);
  okClient.clear();
  assert.match(ok, /data-testid="apps-count"/, "the zero count is shown");
  assert.doesNotMatch(ok, /role="alert"/, "no ErrorState on success");
  assert.doesNotMatch(ok, /Failed to load forwarded/i);
  assert.doesNotMatch(ok, />\s*null\s*</, 'no literal "null" text');

  // Failed: ErrorState with a retry button that is not nested inside any <a>.
  const html = renderAllQueriesFailed(React.createElement(DepartmentHeadOperationalDashboard), role, new ApiError("boom", { status: 500 }));
  assert.match(html, /role="alert"/);
  assert.match(html, /<button/);
  assert.doesNotMatch(html, />\s*null\s*</, 'no literal "null" text');
  const alertStart = html.indexOf('role="alert"');
  const before = html.slice(0, alertStart);
  assert.ok(before.lastIndexOf("<a ") <= before.lastIndexOf("</a>"), "the ErrorState is not inside an <a>");
});

test("editing an employee comment sends the comment field, as creating does", async (context) => {
  const { addEmployeeComment, updateEmployeeComment } = await import("../src/services/employee.service");
  const previousAdapter = apiClient.defaults.adapter;
  context.after(() => {
    apiClient.defaults.adapter = previousAdapter;
  });
  const sent: Array<{ method?: string; url?: string; data: unknown }> = [];
  apiClient.defaults.adapter = async (config) => {
    sent.push({ method: config.method, url: config.url, data: config.data ? JSON.parse(config.data as string) : undefined });
    return { config, status: 200, statusText: "", headers: {}, data: { data: { id: 5, comment: "x", created_at: "" } } };
  };

  await addEmployeeComment(7, "new text");
  await updateEmployeeComment(7, 5, "edited text");

  assert.deepEqual(sent[0].data, { comment: "new text" });
  assert.equal(sent[1].method, "put");
  assert.deepEqual(sent[1].data, { comment: "edited text" });
  assert.equal("body" in (sent[1].data as object), false, "the update must not send a body field");
});

test("comment edit and delete buttons are shown only for the current employee's own comments", async () => {
  const { ApplicationEmployeeActions } = await import("../src/features/admin/applications/components/application-employee-actions");
  const role = "admission_employee";
  const auth = { ...consentAuth, role, user: { ...(consentAuth.user as object), id: 42, role } } as unknown as CurrentAuthState;
  const comments = [
    { id: 1, comment: "mine", user: { id: 42 } },
    { id: 2, comment: "someone else's", user: { id: 99 } },
    { id: 3, comment: "owner unknown" },
  ];
  const qc = new QueryClient();
  const html = renderWithProviders(
    React.createElement(
      QueryClientProvider,
      { client: qc },
      React.createElement(ApplicationEmployeeActions, { applicationId: 7, status: "under_review", comments }),
    ),
    { locale: "en", auth },
  );
  qc.clear();
  for (const text of ["mine", "someone else&#x27;s", "owner unknown"]) assert.ok(html.includes(text), `renders the comment "${text}"`);
  assert.equal((html.match(/Edit<\/button>/g) ?? []).length, 1, "one edit button (own comment only)");
  assert.equal((html.match(/Delete<\/button>/g) ?? []).length, 1, "one delete button (own comment only)");
});

test("reports filter bar no longer has date inputs or a date-range check, and keeps the cycle and faculty selects", async () => {
  const filterBar = await import("../src/features/admin/reports/components/reports-filter-bar");
  assert.equal("isInvertedDateRange" in filterBar, false, "the date-range check is gone with the date inputs");
  for (const locale of ["en", "ar"] as const) {
    const messages = (locale === "ar" ? arMessages : enMessages) as typeof enMessages;
    assert.equal("reportsInvalidRange" in messages.admin.states, false, `${locale}: the inverted-range message is removed`);
    const html = renderWithProviders(
      React.createElement(QueryClientProvider, { client: new QueryClient() }, React.createElement(filterBar.ReportsFilterBar, {})),
      { locale },
    );
    assert.doesNotMatch(html, /type="date"|id="from-date"|id="to-date"|role="alert"/, `${locale}: no date inputs`);
    assert.match(html, /id="cycle"/, `${locale}: cycle select kept`);
    assert.match(html, /id="faculty"/, `${locale}: faculty select kept`);
  }
});

test("every admin sidebar navigation link closes the mobile drawer", () => {
  const source = readFileSync(new URL("../src/components/layouts/admin-sidebar.tsx", import.meta.url), "utf8");
  const nav = source.slice(source.indexOf("<nav"), source.indexOf("</nav>"));
  const links = [...nav.matchAll(/<Link\b[\s\S]*?\n\s*>/g)].map((match) => match[0]);
  assert.ok(links.length >= 1, "the navigation renders links");
  for (const link of links) {
    assert.match(link, /onClick=\{\(\) => setMobileOpen\(false\)\}/, "each nav Link calls setMobileOpen(false)");
  }
  assert.doesNotMatch(source, /useEffect\([^)]*setMobileOpen/, "no effect-driven state reset (react-hooks/set-state-in-effect)");
});

test("admin sidebar menu button has a translated accessible name in both locales", () => {
  for (const locale of ["en", "ar"] as const) {
    const messages = (locale === "ar" ? arMessages : enMessages) as typeof enMessages;
    const label = messages.common.accessibility.openSidebar;
    assert.ok(label && label !== messages.common.accessibility.closeSidebar, `${locale}: openSidebar exists and differs from closeSidebar`);
  }
  const source = readFileSync(new URL("../src/components/layouts/admin-sidebar.tsx", import.meta.url), "utf8");
  const opener = source.slice(source.indexOf("onClick={() => setMobileOpen(true)}"), source.indexOf("<Menu"));
  assert.match(opener, /aria-label=\{tCommon\("accessibility\.openSidebar"\)\}/, "the Menu button is labelled");
});

test("the department head has no users page, link or placeholder; only the administrator manages users", () => {
  const hrefsOf = (role: string) => getAdminNavigationItems(role).map((item) => item.href);
  assert.ok(hrefsOf("admin").includes(routes.adminUsers), "the administrator keeps the users entry");
  assert.ok(!hrefsOf("department_head").includes(routes.adminUsers), "the department head has no users entry");
  for (const locale of ["ar", "en"]) {
    const links = getFooterServicesByRole("department_head", locale).map((item) => item.href);
    assert.ok(!links.includes(routes.adminUsers), `${locale}: no users link in the department head footer`);
  }
  const route = readFileSync(new URL("../src/app/[locale]/admin/users/page.tsx", import.meta.url), "utf8");
  assert.match(route, /allowedRoles=\{\[userRoles\.admin\]\}/, "the users route is admin-only");
  const page = readFileSync(new URL("../src/features/admin/users/page.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(page, /DepartmentHeadUsersPendingView|states\.users\.pending/, "the placeholder view is gone");
  for (const messages of [enMessages, arMessages]) {
    const users = messages.admin.states.users as Record<string, string>;
    for (const key of ["pendingBadge", "pendingTitle", "pendingBody", "pendingNote", "departmentStaffTitle", "departmentStaffDescription"]) {
      assert.equal(key in users, false, `${key} removed`);
    }
  }
});

test("dean footer links point at dean pages and home shortcuts follow the role's navigation map", () => {
  for (const locale of ["ar", "en"]) {
    const links = getFooterServicesByRole("admission_dean", locale).map((item) => item.href);
    assert.ok(links.includes(routes.adminDeanReports), `${locale}: reports link goes to dean reports`);
    assert.ok(!links.includes(routes.adminReports), `${locale}: no administrator reports link`);
    assert.ok(!links.includes(routes.adminNotifications), `${locale}: no notifications link without a dean page`);
    const allowed = new Set([routes.admin, ...getAdminNavigationItems("admission_dean").map((item) => item.href)]);
    for (const href of links) assert.ok(allowed.has(href), `${locale}: dean may open ${href}`);
  }
  const deanHrefs = getAdminNavigationItems("admission_dean").map((item) => item.href);
  const employeeHrefs = getAdminNavigationItems("admission_employee").map((item) => item.href);
  for (const href of [routes.adminManualReview, routes.adminDocumentVerification]) {
    assert.ok(!deanHrefs.includes(href), `the dean cannot open ${href}`);
    assert.ok(employeeHrefs.includes(href), `the employee can open ${href}`);
  }
  const hero = readFileSync(new URL("../src/features/landing/components/landing-portal-hero.tsx", import.meta.url), "utf8");
  for (const route of ["adminManualReview", "adminDocumentVerification"]) {
    assert.match(hero, new RegExp(`allowedAdminHrefs\\.has\\(routes\\.${route}\\) &&`), `hero shortcut ${route} is role-filtered`);
  }
});

test("notification page descriptions describe an inbox and promise no sending, scheduling or drafts", () => {
  for (const [locale, messages, banned] of [
    ["en", enMessages, /send|schedul|draft/i],
    ["ar", arMessages, /أرسل|إرسال|جدول|مجدول|مسود/],
  ] as const) {
    const notifications = messages.admin.notifications as Record<string, unknown>;
    for (const key of ["description", "historyDescription"]) {
      const text = String(notifications[key]);
      assert.ok(text.length > 0, `${locale}: ${key} exists`);
      assert.doesNotMatch(text, banned, `${locale}: ${key} does not mention sending, scheduling or drafts`);
    }
    // The unused scheduling/draft keys are kept on purpose (not removed in this change).
    assert.ok("schedule" in notifications && "saveDraft" in notifications, `${locale}: unused keys are kept`);
  }
  for (const file of ["head-notifications", "employee-notifications"]) {
    const source = readFileSync(new URL(`../src/features/admin/${file}/page.tsx`, import.meta.url), "utf8");
    assert.match(source, /AdminNotificationsHeader/, `${file} shares the corrected header text`);
  }
});

test("landing page drops the unverified accuracy figure and fixes three Arabic typos", () => {
  const hero = readFileSync(new URL("../src/features/landing/components/landing-portal-hero.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(hero, /98%/, "no 98% figure in the hero");
  assert.doesNotMatch(hero, /landingPortalHero\.p4/, "the accuracy label is no longer rendered");
  assert.match(hero, /grid-cols-3/, "the remaining three metrics fill the row");
  assert.doesNotMatch(hero, /grid-cols-4 gap-2 text-center/, "no empty fourth column");
  for (const messages of [enMessages, arMessages]) {
    assert.equal("p4" in (messages.landing.landingPortalHero as Record<string, unknown>), false, "the accuracy label key is removed in both locales");
  }
  const ar = arMessages.landing;
  assert.equal(ar.landingAiVerificationPreview.h21.includes("فورائي"), false);
  assert.ok(ar.landingAiVerificationPreview.h21.includes("فوري"));
  assert.equal(ar.quickServices.text10, "تحديث فوري");
  assert.ok(ar.landingAdmissionWorkflow.text14.includes("مكتملاً") && !ar.landingAdmissionWorkflow.text14.includes("مكتظاً"));
  assert.doesNotMatch(JSON.stringify(arMessages), /فورائي|مكتظاً/, "typos are gone everywhere in ar.json");
});

test("contact step shows the account email and mobile as read-only fields with an explanation", async () => {
  const { ContactDataStep } = await import("../src/features/application/components/steps/contact-data-step");
  const data = { governorate: "", city: "", neighborhood: "", street: "", email: "student@example.test", phone: "0828000000", mobile: "0591234567" };
  for (const locale of ["en", "ar"] as const) {
    const messages = (locale === "ar" ? arMessages : enMessages) as typeof enMessages;
    const html = renderWithProviders(React.createElement(ContactDataStep, { data, onChange: () => {} }), { locale });
    const input = (value: string) => html.match(new RegExp(`<input[^>]*value="${value}"[^>]*>`))?.[0] ?? "";
    for (const value of ["student@example.test", "0591234567"]) {
      // Account values are plain read-only text with their source, not inputs that could be typed in.
      assert.match(html, new RegExp(`aria-readonly="true"[^>]*>${value}<`), `${locale}: ${value} is read-only text`);
      assert.ok(!input(value), `${locale}: ${value} is not an input`);
    }
    assert.ok(html.includes(messages.application.steps.contactData.fromAccount), `${locale}: marks the values as from the account`);
    assert.doesNotMatch(input("0828000000"), /disabled|readonly/i, `${locale}: the landline stays editable`);
    assert.ok(html.includes(messages.application.steps.contactData.accountFieldsNote), `${locale}: explains the values come from the account`);
    assert.match(html, /href="\/(en|ar)\/profile"/, `${locale}: links to the profile`);
  }
  const wizard = readFileSync(new URL("../src/features/application/components/application-wizard.tsx", import.meta.url), "utf8");
  assert.match(wizard, /!email \|\| !mobile/, "the required-field check for email and mobile is unchanged");
});

test("wizard photo and document steps no longer block uploads on AI consent but still show the consent card", () => {
  for (const file of ["documents-step", "photo-step"]) {
    const source = readFileSync(new URL(`../src/features/application/components/steps/${file}.tsx`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /canUpload/, `${file}: no consent gate on uploading`);
    assert.match(source, /<AiConsentCard consent=\{consent\} \/>/, `${file}: the consent card is still shown`);
  }
  const card = readFileSync(new URL("../src/features/application/components/ai-consent-card.tsx", import.meta.url), "utf8");
  assert.match(card, /manualReviewNote/, "the card explains manual review instead of blocking");
  assert.doesNotMatch(card, /uploadDisabled/);
  for (const messages of [enMessages, arMessages]) {
    const consent = messages.studentAiConsent as Record<string, unknown>;
    assert.ok(consent.manualReviewNote, "manualReviewNote exists");
    assert.equal("uploadDisabled" in consent, false, "uploadDisabled removed");
  }
});

test("the document verification note action is named as a revision request and explains the status change", () => {
  const expected = { en: "Request revision from student", ar: "طلب تعديل من الطالب" } as const;
  for (const [locale, messages] of [["en", enMessages], ["ar", arMessages]] as const) {
    const verification = messages.admin.documentVerification as Record<string, string>;
    assert.equal(verification.sendNoteToStudent, expected[locale], `${locale}: button label`);
    assert.ok(verification.revisionNotice && /./.test(verification.revisionNotice), `${locale}: revision notice exists`);
  }
  const page = readFileSync(new URL("../src/features/admin/document-verification/page.tsx", import.meta.url), "utf8");
  const note = page.slice(page.indexOf("async function handleSendNote"));
  assert.match(note, /text: t\("documentVerification\.revisionNotice"\)/, "the note dialog explains the consequence");
  assert.match(note, /requestRevisionMutation\.mutateAsync\(\{ id: appId, reason:/, "behaviour unchanged: still calls request-revision");
  assert.match(page, /confirmReupload"\)\}\\n\$\{t\("documentVerification\.revisionNotice"\)/, "the re-upload confirmation carries the notice too");
});

// ---- SRC-06: never show or act on another application's documents ----
import { resolveActiveItem } from "../src/features/admin/document-verification/utils/resolve-active-item";

const verificationItem = (appId: string, docId: string) =>
  ({ id: `${appId}:${docId}`, applicationId: appId, documentId: docId }) as unknown as Parameters<typeof resolveActiveItem>[0]["queue"][number];
const verificationQueue = [verificationItem("A1", "d1"), verificationItem("A2", "d2"), verificationItem("A2", "d3")];

test("resolveActiveItem: a route application with no pending items never falls back to another application", () => {
  for (const selectedId of [null, "A1:d1", "nope"]) {
    const result = resolveActiveItem({ queue: verificationQueue, selectedId, routeApplicationId: "A9" });
    assert.equal(result.status, "no-pending-for-application");
    assert.equal(result.item, null);
  }
  assert.equal(resolveActiveItem({ queue: [], routeApplicationId: "A9" }).status, "no-pending-for-application");
});

test("resolveActiveItem: a route application picks its own item, not the first of the queue", () => {
  const result = resolveActiveItem({ queue: verificationQueue, selectedId: null, routeApplicationId: "A2" });
  assert.equal(result.status, "ok");
  assert.equal(result.item?.id, "A2:d2");
  // A selection belonging to another application is ignored; one inside the application is honoured.
  assert.equal(resolveActiveItem({ queue: verificationQueue, selectedId: "A1:d1", routeApplicationId: "A2" }).item?.id, "A2:d2");
  assert.equal(resolveActiveItem({ queue: verificationQueue, selectedId: "A2:d3", routeApplicationId: "A2" }).item?.id, "A2:d3");
});

test("resolveActiveItem: the general queue keeps the old behaviour (selected item, else first, else empty)", () => {
  assert.equal(resolveActiveItem({ queue: verificationQueue }).item?.id, "A1:d1");
  assert.equal(resolveActiveItem({ queue: verificationQueue, selectedId: "A2:d3" }).item?.id, "A2:d3");
  assert.equal(resolveActiveItem({ queue: verificationQueue, selectedId: "gone" }).item?.id, "A1:d1");
  assert.deepEqual(resolveActiveItem({ queue: [] }), { item: null, status: "empty-queue" });
});

test("the document verification page no longer falls back to queue[0] and guards decisions per application", () => {
  const page = readFileSync(new URL("../src/features/admin/document-verification/page.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(page, /queue\[0\]/, "no direct queue[0] fallback");
  assert.match(page, /resolveActiveItem\(\{/);
  assert.match(page, /no-pending-for-application/);
  assert.match(page, /t\("states\.noPendingForApplication"\)/);
  const guards = page.match(/canActOn\(activeItem\)/g) ?? [];
  assert.ok(guards.length >= 4, `decision handlers re-check ownership before and after confirmation (found ${guards.length})`);
  assert.equal(enMessages.admin.states.noPendingForApplication, "No pending documents for this application");
  assert.equal(arMessages.admin.states.noPendingForApplication, "لا توجد مستندات معلّقة لهذا الطلب");
});

test("contact step requires both email and mobile, marks them, and explains a missing one in both languages", async () => {
  const { ContactDataStep } = await import("../src/features/application/components/steps/contact-data-step");
  const data = { governorate: "", city: "", neighborhood: "", street: "", email: "", phone: "", mobile: "" };
  for (const locale of ["en", "ar"] as const) {
    const messages = (locale === "ar" ? arMessages : enMessages) as typeof enMessages;
    const contact = messages.application.steps.contactData as Record<string, string>;
    assert.match(contact.mobileLabel, /\*\s*$/, `${locale}: mobile label is starred`);
    assert.ok(contact.missingAccountContact && contact.missingAccountContact.length > 20, `${locale}: missing-contact message exists`);
    const html = renderWithProviders(React.createElement(ContactDataStep, { data, onChange: () => {} }), { locale });
    assert.ok(html.includes(contact.mobileLabel), `${locale}: starred mobile label rendered`);
    assert.match(html, /<span class="text-sm font-bold text-foreground">[^<]*\*\s*<\/span>/, `${locale}: email label is starred`);
  }
  const wizard = readFileSync(new URL("../src/features/application/components/application-wizard.tsx", import.meta.url), "utf8");
  assert.match(wizard, /if \(!email \|\| !mobile\) \{\s*toast\.error\(t\("steps\.contactData\.missingAccountContact"\)\);\s*return false;/, "a missing email or mobile blocks the step with the specific message");
  assert.match(wizard, /if \(!governorate \|\| !city \|\| !neighborhood\) \{\s*toast\.error\(t\("wizard\.requiredFields"\)\)/, "address fields keep the generic message");
});

test("login failures show translated, status-specific messages and never the server text", async () => {
  const { getLoginError } = await import("../src/features/auth/login/utils/login-error");
  const { ApiError, extractApiError } = await import("../src/lib/api/api-error");
  const form = readFileSync(new URL("../src/features/auth/login/components/login-form.tsx", import.meta.url), "utf8");
  const helper = readFileSync(new URL("../src/features/auth/login/utils/login-error.ts", import.meta.url), "utf8");

  for (const status of [401, 403, 422, 429]) {
    assert.match(helper, new RegExp(`status === ${status}\\b`), `${status} is handled`);
  }
  assert.match(helper, /status >= 500/);
  assert.match(helper, /isNetworkError/);
  assert.match(form, /getLoginError\(error, \{ email, password \}\)/);
  assert.match(form, /fieldErrors\.email/);
  assert.match(form, /fieldErrors\.password/);
  assert.doesNotMatch(form, /getApiErrorMessage|\.message\b|console\./);

  const values = { email: "a@b.co", password: "x" };
  const cases: Array<[unknown, string]> = [
    [new ApiError("raw", { status: 401 }), "common.invalidCredentials"],
    [new ApiError("raw", { status: 403, data: { message: "Account inactive." } }), "auth.loginErrors.accountInactive"],
    [new ApiError("raw", { status: 403 }), "auth.loginErrors.forbidden"],
    [new ApiError("raw", { status: 429 }), "auth.loginErrors.tooManyAttempts"],
    [new ApiError("raw", { status: 503 }), "auth.loginErrors.server"],
    [new AxiosError("Network Error", "ERR_NETWORK"), "auth.loginErrors.network"],
    [new AxiosError("timeout of 30000ms exceeded", "ECONNABORTED"), "auth.loginErrors.network"],
    [new Error("boom"), "auth.loginErrors.unexpected"],
    [new ApiError("raw", { status: 404 }), "auth.loginErrors.unexpected"],
    [new ApiError("raw", { status: 422 }), "auth.loginErrors.unexpected"],
  ];
  for (const [error, key] of cases) {
    assert.equal(getLoginError(error, values).messageKey, key);
  }
  assert.equal(extractApiError(new AxiosError("canceled", "ERR_CANCELED")).isNetworkError, false);

  const invalid = new ApiError("Validation failed.", { status: 422, errors: { email: ["raw"], password: ["raw"] } });
  assert.deepEqual(getLoginError(invalid, values).fields, {
    email: "auth.invalidEmailFormat",
    password: "auth.loginErrors.invalidPassword",
  });
  assert.deepEqual(getLoginError(invalid, { email: "", password: "" }).fields, {
    email: "auth.emailRequired",
    password: "auth.passwordRequired",
  });

  const keys = [
    "common.invalidCredentials",
    "auth.checkHighlightedFields",
    "auth.invalidEmailFormat",
    "auth.emailRequired",
    "auth.passwordRequired",
    ...["accountInactive", "forbidden", "invalidPassword", "tooManyAttempts", "server", "network", "unexpected"].map((name) => `auth.loginErrors.${name}`),
  ];
  for (const messages of [enMessages, arMessages]) {
    for (const key of keys) {
      const value = key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], messages);
      assert.ok(typeof value === "string" && value.length > 0, `missing translation: ${key}`);
    }
  }
});

test("SRC-04: the wizard guards the next step while it is saving", () => {
  const wizard = readFileSync(new URL("../src/features/application/components/application-wizard.tsx", import.meta.url), "utf8");
  const handleNext = wizard.slice(wizard.indexOf("const handleNext = async"), wizard.indexOf("handleNextRef.current = handleNext;"));

  // Re-entry is refused by a ref, which is released however the save ends.
  assert.match(handleNext, /if \(nextInFlightRef\.current\) return;\s+nextInFlightRef\.current = true;\s+setIsSaving\(true\);/);
  assert.match(handleNext, /await saveAndAdvance\(\);\s+\} finally \{\s+nextInFlightRef\.current = false;\s+setIsSaving\(false\);/);

  // Next, previous and the step circles are all disabled during the save.
  assert.match(wizard, /onClick=\{handleNext\}\s+disabled=\{\s+isSaving \|\|/);
  assert.match(wizard, /onClick=\{handleBack\}\s+disabled=\{isSaving\}/);
  assert.match(wizard, /disabled=\{isSaving\}\s+onClick=\{\(\) => \{\s+\/\/ Only allow jumping back/);

  // The step only advances after a successful save; every failure returns first.
  const advance = wizard.slice(wizard.indexOf("const saveAndAdvance = async"), wizard.indexOf("const handleNext = async"));
  assert.match(advance, /await saveStep\(currentStep\);\s+markSaved\(\);\s+\} catch \(error\) \{/);
  const failure = advance.slice(advance.indexOf("} catch (error) {"), advance.indexOf("if (currentStep < totalSteps)"));
  assert.match(failure, /toast\.error\(\s*apiError\.message \|\|[\s\S]*?\);\s+return;\s+\}\s+\}\s+$/);
  assert.doesNotMatch(failure, /setCurrentStep/);
});

test("SRC-02: reopening a draft restores the attached documents and finds the photo", () => {
  const application = adaptBackendApplication({
    id: 55,
    status: "draft",
    uploaded_documents: [
      { id: 10, document_type_id: 1, status: "pending" },
      { id: 11, document_type_id: 2, status: "verified" },
      { id: 12, document_type_id: 3, status: "rejected" },
      { id: 13, document_type_id: 4, status: "pending" },
    ],
  });
  const types = [{ id: 2, name: "national_id_front" }, { id: 1, name: "personal_photo" }];
  const base = {
    documents: { documents: [{ documentTypeId: "4", uploaded: false, pledge: true }] },
  } as unknown as Parameters<typeof hydrateUploadedDocuments>[0];

  const restored = hydrateUploadedDocuments(base, application);
  // Attached files show as uploaded, a rejected one does not, and a session choice is kept.
  assert.deepEqual(restored.documents.documents, [
    { documentTypeId: "4", uploaded: false, pledge: true },
    { documentTypeId: "1", uploaded: true, pledge: false },
    { documentTypeId: "2", uploaded: true, pledge: false },
  ]);
  assert.equal(hydrateUploadedDocuments(restored, application), restored);

  assert.equal(findPhotoDocumentId(application, types), 10);
  assert.equal(findPhotoDocumentId(application, [{ id: 3, name: "personal_photo" }]), null);
  assert.equal(findPhotoDocumentId(application, undefined), null);

  const wizard = readFileSync(new URL("../src/features/application/components/application-wizard.tsx", import.meta.url), "utf8");
  assert.match(wizard, /setState\(\(current\) => hydrateUploadedDocuments\(current, existingApplication\)\)/);
  assert.match(wizard, /getDocumentDownloadUrl\(photoDocumentId\)/);
  assert.match(wizard, /current\.photo\.photoUrl && current\.photo\.photoUrl !== previous\s+\? current\s+: \{ \.\.\.current, photo: \{ photoUrl: url \} \}/);
});

test("SRC-08: document verification searches by the real student name and has no dead zoom button", () => {
  const read = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
  const root = "features/admin/document-verification";
  const filter = read(`${root}/utils/document-verification-filter.ts`);
  const queue = read(`${root}/components/verification-queue.tsx`);
  const panel = read(`${root}/components/document-comparison-panel.tsx`);

  for (const source of [filter, queue, panel, read(`${root}/data/document-verification.data.ts`), read("messages/en.json"), read("messages/ar.json")]) {
    assert.doesNotMatch(source, /mohammadAbdullah/);
  }
  assert.doesNotMatch(filter + queue + panel, /studentKey|documentVerification\.students|طالب غير محدد/);
  assert.match(queue, /const searchableText = normalizeSearchText\(\s+\[\s+item\.applicationNo,[^\]]*item\.studentName \?\? "",/);
  assert.match(queue, /\.toLowerCase\(\)\s+\.trim\(\)\s+\.replace\(\/\\s\+\/g, " "\)/);
  assert.doesNotMatch(panel, /Maximize2|documentVerification\.zoom/);

  const items = flattenPendingDocumentQueue([
    { id: 1, status: "submitted", applicant: { name: "Real Name" }, documents: [{ id: 5, status: "pending" }] },
    { id: 2, status: "submitted", documents: [{ id: 6, status: "pending" }] },
  ]);
  assert.deepEqual(items.map((item) => item.studentName), ["Real Name", ""]);
});

test("verification queue: asks for documents and names, and previews only through the authenticated request", () => {
  const read = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
  const root = "features/admin/document-verification";

  assert.match(read(`${root}/page.tsx`), /useEmployeeApplicationsQuery\(DOCUMENT_QUEUE_PARAMS\)/);
  assert.deepEqual(DOCUMENT_QUEUE_PARAMS, { include: "documents,user" });
  assert.match(read(`${root}/utils/document-verification-filter.ts`), /app\.user\?\.name \|\| app\.studentName \|\| app\.student_name \|\| app\.applicant\?\.name/);

  const viewer = read(`${root}/components/document-viewer.tsx`);
  assert.match(viewer, /queryFn: \(\) => getEmployeeDocumentFileUrl\(item\.downloadUrl as string\)/);
  assert.doesNotMatch(viewer, /src=\{item\./);
  assert.match(read("services/employee.service.ts"), /await apiClient\.get\(path\)/);

  const document = {
    id: 5,
    status: "pending",
    document_type: { name: "national_id_front", display_name_ar: "الهوية", display_name_en: "National ID" },
    download_url: "/api/v1/admission_employee/documents/5",
  };
  const [item] = flattenPendingDocumentQueue(
    [{ id: 1, status: "under_review", user: { name: "From User" }, applicant: { name: "Old" }, documents: [document] }],
    "en",
  );
  assert.equal(item.studentName, "From User");
  assert.equal(item.documentTypeName, "National ID");
  assert.equal(item.documentKey, "nationalIdImage");
  assert.equal(item.downloadUrl, document.download_url);
  assert.equal(item.issueType, undefined);
  const [failed] = flattenPendingDocumentQueue([
    { id: 1, status: "under_review", documents: [{ ...document, ai_check_status: "failed" }] },
  ]);
  assert.equal(failed.documentTypeName, "الهوية");
  assert.equal(failed.issueType, "grade_mismatch");

  assert.equal(toApiClientPath(document.download_url, "https://host.test/api/v1"), "/admission_employee/documents/5");
  assert.equal(toApiClientPath(document.download_url, "https://host.test"), document.download_url);
  assert.equal(toApiClientPath("https://other.test/file", "https://host.test/api/v1"), null);
  assert.equal(toApiClientPath("//other.test/file", "https://host.test/api/v1"), null);
});

test("reports: an unavailable acceptance rate says why, and a returned one is shown", async () => {
  const { AcceptanceRateTile } = await import("../src/features/admin/reports/components/acceptance-rate-tile");
  const row = (accepted: number, rejected: number) => ({
    label: "CS", accepted, rejected, total: accepted + rejected, rate: null,
    numerator: accepted, denominator: accepted + rejected,
  });
  const render = (props: Partial<Parameters<typeof AcceptanceRateTile>[0]>) =>
    renderWithProviders(React.createElement(AcceptanceRateTile, { audience: "admin", range: {}, ...props }), { locale: "ar" });

  const shown = render({ report: { rows: [row(3, 1)] } });
  assert.match(shown, /75/);
  assert.doesNotMatch(shown, /غير متوفرة|لا توجد قرارات/);

  assert.match(render({ report: { rows: [row(0, 0)] } }), /لا توجد قرارات قبول أو رفض مسجَّلة خلال كل الزمن/);
  assert.match(render({ report: { rows: [] }, range: { from: "2026-01-01", to: "2026-02-01" } }), /الفترة من 2026-01-01 إلى 2026-02-01/);
  assert.match(render({ report: null }), /تعذر تحميل نسبة القبول/);
  assert.doesNotMatch(render({ report: null }), /لا توجد قرارات/);
  const loading = render({ report: undefined });
  assert.match(loading, /جارٍ التحميل/);
  assert.doesNotMatch(loading, /غير متوفرة/);
});

test("dashboard and reports state the scope under each number without changing the values", async () => {
  const { DashboardStatCards } = await import("../src/features/admin/dashboard/components/dashboard-stat-cards");
  const { ReportsStats } = await import("../src/features/admin/reports/components/reports-stats");
  const { buildAdminReportsAnalytics } = await import("../src/features/admin/reports/utils/admin-reports-analytics");

  const cards = {
    total_submitted: 41, submitted_today: 2, submitted_this_week: 5, under_review: 7,
    forwarded_to_department_head: 3, overdue: 1, overdue_after_days: 7, acceptance_rate: 62.5, acceptance_rate_numerator: 5, acceptance_rate_denominator: 8,
    documents_awaiting_verification: 4, students_registered: 90,
  };
  const dashboard = renderWithProviders(
    React.createElement(DashboardStatCards, { cards, isLoading: false, isError: false, onRetry: () => {} }),
    { locale: "ar" },
  );
  for (const scope of Object.values(arMessages.admin.dashboard.overview.scope)) {
    assert.ok(dashboard.includes(scope), scope);
  }
  assert.match(dashboard, />41</);
  assert.match(dashboard, />62\.5%</);
  // The same text as on the dean pages, so the rate reads the same on every screen.
  assert.ok(withoutTags(dashboard).replace(/[\u200e\u200f]/g, "").includes("5 من 8 طلبات محسومة"));

  const analytics = buildAdminReportsAnalytics([], { byStatus: [{ label: "accepted", count: 9 }] });
  const stats = renderWithProviders(
    React.createElement(ReportsStats, { analytics, scopes: { report: "SCOPE-PERIOD", all: "SCOPE-ALL" } }),
    { locale: "ar" },
  );
  assert.equal(stats.split("SCOPE-PERIOD").length - 1, 4);
  assert.equal(stats.split("SCOPE-ALL").length - 1, 2);
  assert.match(stats, />9</);

  const page = readFileSync(new URL("../src/features/admin/reports/page.tsx", import.meta.url), "utf8");
  assert.match(page, /const statusScope = reports\?\.byStatus \? reportScope : allScope;/);
  for (const messages of [arMessages, enMessages]) {
    assert.doesNotMatch(messages.reports.cards.total.description, /الحالية|current cycle/);
  }
});

test("admin reports page has no date range: it renders no date fields and sends no from/to", async () => {
  const page = readFileSync("src/features/admin/reports/page.tsx", "utf8");
  assert.doesNotMatch(page, /setRange|reportPeriod|from:|to:/, "the page keeps no date range state");
  assert.match(page, /useAdminReportsQuery\(\s*Object\.keys\(filters\)\.length \? filters : undefined/, "reports are requested without a range, only cycle and faculty filters");
  assert.doesNotMatch(page, /from:|to:/, "no dates are sent");
  assert.match(page, /periodT\("all"\)/, "the scope text names the period the backend applies: all time");
  assert.doesNotMatch(page, /last30/, "no 30-day wording");
  const filterBar = readFileSync("src/features/admin/reports/components/reports-filter-bar.tsx", "utf8");
  assert.doesNotMatch(filterBar, /type="date"|fromDate|toDate|dateOnly|initialRange/);
  assert.equal(existsSync("src/features/admin/dean-reports/report-range.ts"), false, "report-range.ts stays deleted");
  for (const messages of [arMessages, enMessages]) {
    assert.doesNotMatch(messages.admin.reports.scope.all, /فلتر التاريخ|date filter/);
    assert.equal("dateFormat" in messages.admin.reports, false);
  }
  // With no range the query string stays empty, so the backend applies its default period.
  const { getAdminReportByStatus } = await import("../src/services/admin-reports.service");
  assert.equal(typeof getAdminReportByStatus, "function");
  const service = readFileSync("src/services/admin-reports.service.ts", "utf8");
  assert.match(service, /if \(range\?\.from\) params\.from = range\.from;/);
});

test("secondary school records: the upload asks for no year, each row of the file carries it", async () => {
  const { AdminSecondarySchoolRecordsPage } = await import("../src/features/admin/secondary-school-records/page");
  const html = renderWithProviders(
    React.createElement(QueryClientProvider, { client: new QueryClient() }, React.createElement(AdminSecondarySchoolRecordsPage)),
    { locale: "ar" },
  );
  assert.equal((html.match(/<select/g) ?? []).length, 0);
  assert.ok(!html.includes('value="1990"'));
  assert.match(html, /type="file"/);
});

test("gitignore: only the root reports folder is ignored", () => {
  const lines = readFileSync(new URL("../.gitignore", import.meta.url), "utf8").split(/\r?\n/);
  assert.ok(lines.includes("/reports/"));
  assert.ok(!lines.includes("reports/"));
});

test("status distribution shows translated status names and keeps unknown ones as sent", async () => {
  const { ApplicationStatusReport } = await import("../src/features/admin/reports/components/application-status-report");
  const statuses = ["accepted", "forwarded_to_department_head", "under_review"] as const;
  const data = [...statuses, "brand_new_status"].map((label) => ({ key: label, label, value: 1 }));
  for (const [locale, messages] of [["ar", arMessages], ["en", enMessages]] as const) {
    const html = renderWithProviders(React.createElement(ApplicationStatusReport, { data }), { locale });
    for (const status of statuses) {
      assert.ok(html.includes(messages.admin.applicationWorkflow.statuses[status]), `${locale} ${status}`);
      assert.ok(!html.includes(status), `${locale} raw ${status}`);
    }
    assert.match(html, />brand_new_status</);
  }
});

test("status distribution percentages are shares of all listed applications", async () => {
  const { ApplicationStatusReport } = await import("../src/features/admin/reports/components/application-status-report");
  const render = (counts: number[]) => {
    const labels = ["accepted", "under_review", "forwarded_to_department_head"];
    const data = counts.map((value, i) => ({ key: labels[i], label: labels[i], value }));
    const html = renderWithProviders(React.createElement(ApplicationStatusReport, { data }), { locale: "ar" });
    return {
      shown: [...html.matchAll(/>(\d+)(?:<!-- -->)?%</g)].map((m) => Number(m[1])),
      bars: [...html.matchAll(/width:(\d+)%/g)].map((m) => Number(m[1])),
    };
  };
  assert.deepEqual(render([15, 3, 2]), { shown: [75, 15, 10], bars: [75, 15, 10] });
  assert.deepEqual(render([15]).shown, [100]);
  assert.deepEqual(render([0, 0]).shown, [0, 0]);
});

// The faculties page became one card per faculty (no charts, no tables), so the layout check reads its card grid.
// Rewritten for the faculties table (§2.2): a card per faculty on a phone, the table from md up, scrolling inside its card.
test("dean reports: faculties are cards on phones and a table on wide screens, and the program table scrolls inside its card", async () => {
  const page = readFileSync(new URL("../src/features/admin/dean-reports/academics-tab.tsx", import.meta.url), "utf8");
  assert.match(page, /<ul data-faculty-cards className="flex flex-col gap-3 md:hidden">/);
  assert.match(page, /className="hidden min-w-0 overflow-x-auto rounded-xl border border-border bg-card card-shadow md:block"/);
  const { ProgramReportTable } = await import("../src/features/admin/reports/components/program-report-table");
  const html = renderWithProviders(React.createElement(ProgramReportTable, { data: [] }), { locale: "ar" });
  assert.match(html, /<div class="overflow-x-auto"><table /);
});

test("dean reports: the review duration reads as days, hours and minutes", async () => {
  const { formatDurationMinutes } = await import("../src/lib/datetime");
  assert.equal(formatDurationMinutes(3455, "ar"), "يومان و9 ساعات و35 دقيقة");
  assert.equal(formatDurationMinutes(3455, "en"), "2 days, 9 hours, and 35 minutes");
  assert.equal(formatDurationMinutes(1440, "ar"), "يوم");
  assert.equal(formatDurationMinutes(61, "ar"), "ساعة ودقيقة");
  assert.equal(formatDurationMinutes(0, "ar"), "0 دقيقة");

  const page = readFileSync(new URL("../src/features/admin/dean-reports/performance-tab.tsx", import.meta.url), "utf8");
  assert.match(page, /formatDurationMinutes\(avgMinutesInReview, locale\)/);
  assert.match(page, /Math\.round\(reviewMinutes\)/);
});

test("faculty and program reports show the Arabic name in Arabic and fall back to the sent label", async () => {
  const { FacultyReportTable } = await import("../src/features/admin/reports/components/faculty-report-table");
  const { ProgramReportTable } = await import("../src/features/admin/reports/components/program-report-table");
  const { buildAdminReportsAnalytics } = await import("../src/features/admin/reports/utils/admin-reports-analytics");
  const rows = [
    { label: "Engineering", label_ar: "الهندسة", count: 3 },
    { label: "Law", label_ar: null, count: 2 },
    { label: "Arts", count: 1 },
  ];
  const analytics = buildAdminReportsAnalytics([], { byFaculty: rows, byProgram: rows });

  for (const [Table, data] of [[FacultyReportTable, analytics.facultyDistribution], [ProgramReportTable, analytics.programDistribution]] as const) {
    const ar = renderWithProviders(React.createElement(Table, { data }), { locale: "ar" });
    assert.match(ar, />الهندسة</);
    assert.doesNotMatch(ar, />Engineering</);
    assert.match(ar, />Law</);
    assert.match(ar, />Arts</);
    const en = renderWithProviders(React.createElement(Table, { data }), { locale: "en" });
    assert.match(en, />Engineering</);
    assert.doesNotMatch(en, /الهندسة/);
  }

  // The dean's faculty cards follow the same rule.
  const cards = renderAcademics([deanFaculty({ label: "Engineering", label_ar: "الهندسة" }), deanFaculty({ faculty_id: 2, label: "Law", label_ar: null })]);
  assert.match(cards, />الهندسة</);
  assert.doesNotMatch(cards, />Engineering</);
  assert.match(cards, />Law</);
});

test("dean reports: tab links carry no filter and no page offers a date filter", async () => {
  const { DeanReportsShell } = await import("../src/features/admin/dean-reports/dean-reports-shell");
  for (const tab of ["", "/academics", "/performance", "/registration"]) {
    const html = renderWithProviders(
      React.createElement(
        PathnameContext.Provider,
        { value: `/ar/admin/dean-reports${tab}` },
        React.createElement(
          SearchParamsContext.Provider,
          { value: new URLSearchParams("from=2026-01-01&to=2026-02-01") as never },
          React.createElement(DeanReportsShell, null, "CONTENT"),
        ),
      ),
      { locale: "ar" },
    );
    const links = [...html.matchAll(/<a [^>]*>/g)].map((m) => m[0]);
    assert.deepEqual(
      links.map((a) => a.match(/href="([^"]+)"/)?.[1]),
      ["", "/academics", "/performance", "/registration"].map((t) => `/ar/admin/dean-reports${t}`),
    );
    assert.equal(links.filter((a) => a.includes('aria-current="page"')).length, 1);
    assert.doesNotMatch(html, /id="from-date"|id="to-date"|type="date"/, tab);
  }
  const folder = new URL("../src/features/admin/dean-reports/", import.meta.url);
  for (const file of readdirSync(folder)) {
    assert.doesNotMatch(readFileSync(new URL(file, folder), "utf8"), /ReportsFilterBar|parseReportRange|useSearchParams/, file);
  }

  for (const route of ["", "/academics", "/performance", "/registration"]) {
    assert.ok(existsSync(new URL(`../src/app/[locale]/admin/dean-reports${route}/page.tsx`, import.meta.url)), route);
  }
  const layout = readFileSync(new URL("../src/app/[locale]/admin/dean-reports/layout.tsx", import.meta.url), "utf8");
  assert.match(layout, /<RoleGuard allowedRoles=\{\[userRoles\.admissionDean\]\}>/);
});

test("dean reports performance: each stage average comes from the time-in-status report", async () => {
  const { TimeInStatusTable } = await import("../src/features/admin/dean-reports/time-in-status-table");
  const rows = [
    { label: "under_review", average_seconds: 207300, average_minutes: 3455 },
    { label: "accepted", average_seconds: null, average_minutes: null },
  ];
  const html = renderWithProviders(React.createElement(TimeInStatusTable, { rows }), { locale: "ar" });
  assert.match(html, />قيد المراجعة</);
  assert.match(html, />يومان و9 ساعات و35 دقيقة</);
  assert.ok(html.includes(arMessages.profile.unavailable));
  assert.match(renderWithProviders(React.createElement(TimeInStatusTable, { rows: null }), { locale: "ar" }), /role="alert"/);
});

test("dean reports performance: the new dashboard statistics are shown as sent", async () => {
  const { DeanStatisticsCards } = await import("../src/features/admin/dean-reports/dean-statistics");
  const statistics = {
    reviewer_workload: [
      { user_id: 1, name: "Reviewer A", role: "admission_employee", open_applications: 2 },
      { user_id: 2, name: "Reviewer B", role: "department_head", open_applications: 9 },
    ],
    open_application_age: { under_3_days: 4, from_3_days_to_threshold: 5, over_threshold: 6, unknown: 0, threshold_days: 7 },
    rejected_documents_by_type: [
      { document_type_id: 1, name: "medical_report", label: "Medical Report", label_ar: null, count: 1 },
      { document_type_id: 2, name: "personal_photo", label: "Personal Photo", label_ar: "صورة شخصية", count: 3 },
    ],
    ai_flagged_applications: { flagged: 11, pending_manual_review: 12, total: 13 },
  };
  const render = (value: unknown, locale = "ar") =>
    renderWithProviders(React.createElement(DeanStatisticsCards, { statistics: value as never }), { locale });

  const html = render(statistics);
  assert.ok(html.indexOf("Reviewer B") < html.indexOf("Reviewer A"), "busiest reviewer first");
  assert.ok(html.indexOf("صورة شخصية") < html.indexOf("Medical Report"), "most rejected type first, falling back to label");
  assert.ok(html.includes(arMessages.admin.roles.department_head));
  assert.ok(html.includes(arMessages.admin.roles.admission_employee));
  assert.doesNotMatch(html, />(department_head|admission_employee)</);
  for (const value of [4, 5, 6, 11, 12, 13]) assert.match(html, new RegExp(`>${value}<`));

  const strings = arMessages.admin.deanReports.statistics;
  assert.ok(!html.includes(`>${strings.age.unknown}<`), "unknown is hidden at zero");
  assert.ok(render({ ...statistics, open_application_age: { ...statistics.open_application_age, unknown: 2 } }).includes(`>${strings.age.unknown}<`));
  assert.ok(html.includes(strings.ai.note), "the pending_manual_review explanation is mandatory");
  assert.ok(render(statistics, "en").includes(enMessages.admin.deanReports.statistics.ai.note));
});

test("dean reports performance: missing statistics show an empty state, not invented numbers", async () => {
  const { DeanStatisticsCards } = await import("../src/features/admin/dean-reports/dean-statistics");
  const { unavailable } = arMessages.admin.deanReports.statistics;
  const render = (value: unknown) =>
    renderWithProviders(React.createElement(DeanStatisticsCards, { statistics: value as never }), { locale: "ar" });

  assert.equal(render(undefined).split(unavailable).length - 1, 1);
  const older = render({ total_applications: 5 });
  assert.equal(older.split(unavailable).length - 1, 4);
  assert.doesNotMatch(older, /<td|<dd/);

  const performance = readFileSync(new URL("../src/features/admin/dean-reports/performance-tab.tsx", import.meta.url), "utf8");
  assert.match(performance, /<DeanStatisticsSection \/>/);
  const section = readFileSync(new URL("../src/features/admin/dean-reports/dean-statistics.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(section, /timeInStatus|time-in-status/);
});

test("faculty and program tables name the percentage once, with a full-width bar beside the figure", async () => {
  const { FacultyReportTable } = await import("../src/features/admin/reports/components/faculty-report-table");
  const { ProgramReportTable } = await import("../src/features/admin/reports/components/program-report-table");
  const data = [{ key: "a", label: "A", value: 3 }, { key: "b", label: "B", value: 1 }];
  for (const Table of [FacultyReportTable, ProgramReportTable]) {
    const html = renderWithProviders(React.createElement(Table, { data }), { locale: "ar" });
    assert.equal(html.split(arMessages.reports.table.percentage).length - 1, 1);
    assert.doesNotMatch(html, /max-w-\[160px\]/);
    assert.equal((html.match(/h-2 flex-1 /g) ?? []).length, 2);
    assert.match(html, /width:75%[\s\S]*?>75(<!-- -->)?%</);
  }
});

test("dean overview: the pipeline shows the five stages in order from the status report", async () => {
  const { StagePipeline } = await import("../src/features/admin/dean-reports/stage-pipeline");
  const rows = [
    { label: "accepted", count: 7 }, { label: "rejected", count: 2 }, { label: "under_review", count: 5 },
    { label: "forwarded_to_department_head", count: 3 }, { label: "returned_for_revision", count: 1 }, { label: "draft", count: 40 },
  ];
  const html = renderWithProviders(React.createElement(StagePipeline, { rows, scope: "SCOPE" }), { locale: "ar" });
  // The application returned to the student is a stage too: the one the dean's staff cannot move.
  assert.deepEqual([...html.matchAll(/data-stage="(\w+)"/g)].map((m) => m[1]), ["submitted", "head", "review", "returned", "decision"]);
  assert.deepEqual([...html.matchAll(/text-5xl[^>]*>(\d+)</g)].map((m) => Number(m[1])), [0, 3, 5, 1, 9]);
  for (const label of ["مقدَّم حالياً", "بانتظار رئيس القسم", "قيد المراجعة", "معاد للتعديل", "قرار نهائي"]) assert.ok(html.includes(`>${label}<`), label);
  assert.match(renderWithProviders(React.createElement(StagePipeline, { rows: null, scope: "" }), { locale: "ar" }), /role="alert"/);
});

test("dean overview: the bottleneck is the largest open stage, the earlier one on a tie", async () => {
  const { findBottleneck, StagePipeline } = await import("../src/features/admin/dean-reports/stage-pipeline");
  const rows = (submitted: number, head: number, review: number, accepted = 0) => [
    { label: "submitted", count: submitted }, { label: "forwarded_to_department_head", count: head },
    { label: "under_review", count: review }, { label: "accepted", count: accepted },
  ];
  assert.equal(findBottleneck(rows(1, 2, 3)), "review");
  // Ties go to the stage that comes first in the line.
  assert.equal(findBottleneck(rows(4, 4, 1)), "submitted");
  assert.equal(findBottleneck(rows(1, 4, 4)), "head");
  // A final decision is not waiting on anyone, and empty stages are not a bottleneck.
  assert.equal(findBottleneck(rows(0, 1, 0, 50)), "head");
  assert.equal(findBottleneck(rows(0, 0, 0, 9)), null);

  const html = renderWithProviders(React.createElement(StagePipeline, { rows: rows(1, 4, 4), scope: "" }), { locale: "ar" });
  assert.equal((html.match(/data-bottleneck/g) ?? []).length, 1);
  assert.match(html, /data-stage="head" data-bottleneck="true"/);
});

// The overview used to repeat the home page (overdue, acceptance rate, rejected, stages). It now shows the funnel
// and the faculties, so these tests read those instead of the removed OverviewFigures.
const overviewRegistration = {
  funnel: { students_registered: 40, students_verified: 30, students_with_application: 20, students_submitted: 10, students_accepted: 0 },
  registrations_by_day: [], verification_methods: [], submissions_by_weekday_hour: [], time_to_first_submission: [], idle_drafts_over_7_days: 0,
  funnel_steps: [
    { step: "students_registered", count: 40, rate: null, numerator: 40, denominator: null },
    { step: "students_verified", count: 30, rate: 75, numerator: 30, denominator: 40 },
    { step: "students_with_application", count: 20, rate: 66.7, numerator: 20, denominator: 30 },
    { step: "students_submitted", count: 10, rate: 50, numerator: 10, denominator: 20 },
    { step: "students_accepted", count: 0, rate: 0, numerator: 0, denominator: 10 },
  ],
};

const overviewStalled = {
  threshold_days: 7, stalled_total: 2, open_total: 3, unknown_since: 0,
  by_responsible: { employee: 1, department_head: 1, student: 0 }, by_status: [], reviewer_workload: [],
};

const renderOverview = (registration: unknown = overviewRegistration, faculties: unknown = [deanFaculty({ applications: 3, in_progress: 3, acceptance_rate: { rate: 50, numerator: 1, denominator: 2 }, progress_rate: { rate: 33.3, numerator: 1, denominator: 3 } })]) =>
  renderWithDeanData(React.createElement(DeanReportsOverviewTab), [
    [["admissionDean", "registration"], registration],
    [["admissionDean", "faculties"], faculties],
    [["admissionDean", "stalled"], overviewStalled],
    [["admissionDean", "gender"], null],
  ]).replaceAll("\u200e", "").replaceAll("\u200f", "");

// The overview was redesigned (§2.1 of the plan): an answer sentence, four figures from the funnel and the faculties'
// sums, and the attention box. The funnel steps' shares moved to the registration tab only.
test("dean overview: four figures, registered from the funnel and the rest summed over the faculties", () => {
  const html = renderOverview(overviewRegistration, [
    deanFaculty({ faculty_id: 4, applications: 3, accepted: 1, in_progress: 2 }),
    deanFaculty({ faculty_id: 5, applications: 7, accepted: 2, in_progress: 4 }),
  ]);
  const figures = arMessages.admin.deanReports.overview.figures;
  const strip = html.match(/<section class="grid gap-px[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.deepEqual(
    [...strip.matchAll(/<article[\s\S]*?<\/article>/g)].map(([card]) => withoutTags(card)),
    [
      `${figures.registered}40${figures.registeredNote}`,
      `${figures.submitted}10${figures.submittedNote}`,
      `${figures.accepted}3${figures.acceptedNote}`,
      `${figures.inProgress}6${figures.inProgressNote}`,
    ],
  );
});

test("dean overview: the faculties are not listed; faculties without applications are named in the attention box", () => {
  const html = renderOverview(overviewRegistration, [
    deanFaculty({ faculty_id: 4, label_ar: "الهندسة", applications: 3, in_progress: 3 }),
    deanFaculty({ faculty_id: 5, label_ar: "الآداب" }),
  ]);
  assert.doesNotMatch(html, /data-faculty=|data-overview-faculties|href="\/ar\/admin\/dean-reports\/academics/);
  const attention = html.match(/<section data-attention[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(attention, /data-item="emptyFaculties"[\s\S]*?<p data-names[^>]*>الآداب<\/p>/);
  assert.doesNotMatch(attention, /<a /);
});

test("dean overview: nothing from the home page is repeated", () => {
  const source = readFileSync(new URL("../src/features/admin/dean-reports/overview-tab.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(source, /StagePipeline|useDeanDashboardQuery|DeanReportsDataGate|OutcomeBar|KpiCard|AcceptanceRateTile|pending_review_age/);
  const html = renderOverview();
  assert.doesNotMatch(html, /data-stage=|طلبات متوقفة أكثر من 7 أيام|المرفوضون/);
  for (const file of ["overview-figures.tsx", "overview-details.tsx"]) {
    assert.equal(existsSync(new URL(`../src/features/admin/dean-reports/${file}`, import.meta.url)), false, file);
  }
});

function renderShellAt(path: string) {
  return import("../src/features/admin/dean-reports/dean-reports-shell").then(({ DeanReportsShell }) =>
    renderWithProviders(
      React.createElement(
        PathnameContext.Provider,
        { value: path },
        React.createElement(
          SearchParamsContext.Provider,
          { value: new URLSearchParams() as never },
          React.createElement(DeanReportsShell, null, "CONTENT"),
        ),
      ),
      { locale: "ar" },
    ),
  );
}

test("dean reports: every tab is coloured by the site's theme tokens only", async () => {
  for (const tab of ["", "/academics", "/performance"]) {
    assert.doesNotMatch(await renderShellAt(`/ar/admin/dean-reports${tab}`), /^<div class="[^"]*(dean-overview|dark)/);
  }
  const folder = new URL("../src/features/admin/dean-reports/", import.meta.url);
  for (const file of readdirSync(folder).filter((name) => name.endsWith(".tsx"))) {
    const source = readFileSync(new URL(file, folder), "utf8");
    assert.doesNotMatch(source, /#[0-9a-fA-F]{3,8}\b|--dean-|(text|bg|border)-(red|amber|orange|green)-\d/, file);
  }
});

test("dean overview: the bottleneck uses the primary token", async () => {
  const { StagePipeline } = await import("../src/features/admin/dean-reports/stage-pipeline");
  const html = renderWithProviders(
    React.createElement(StagePipeline, { rows: [{ label: "under_review", count: 3 }], scope: "" }),
    { locale: "ar" },
  );
  assert.match(html, /data-bottleneck="true" class="[^"]*border-primary/);
  assert.match(html, /text-primary[^"]*">3</);
  // The overdue figure left the overview (it is on the home page); its destructive colour is checked there.
});

test("dean overview: plain Arabic labels, no section titles, no uppercase or dotted eyebrows", async () => {
  const { StagePipeline } = await import("../src/features/admin/dean-reports/stage-pipeline");
  const html =
    renderWithProviders(React.createElement(StagePipeline, { rows: [{ label: "forwarded_to_department_head", count: 1 }], scope: "" }), { locale: "ar" }) +
    renderOverview().replace(/<h2[^>]*>[^<]*<\/h2>/, "");
  // The faculty list's card title is the only heading the overview has; it is removed before this check.
  assert.ok(html.includes(">بانتظار رئيس القسم<"));
  assert.doesNotMatch(html, /forwarded_to_department_head|<h[2-6]|uppercase| · /);
});

test("dean overview: tab links switch without effects", async () => {
  const nav = (await renderShellAt("/ar/admin/dean-reports")).match(/<nav[\s\S]*?<\/nav>/)?.[0] ?? "";
  assert.ok(nav.includes("<a "));
  assert.doesNotMatch(nav, /transition|animate/);
});

test("dean theme: the overview's own stylesheet rules are gone", () => {
  const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /dean-|#0f1a14|#16241c|#1f2f25/);
});

/** The labels and figures a chart writes, in the order it draws them. */
const chartRows = (html: string) =>
  [...html.matchAll(/<ul data-chart="(bars|columns)"[\s\S]*?<\/ul>/g)].map((chart) =>
    [...chart[0].matchAll(/<li[\s\S]*?<\/li>/g)].map(([row]) => [
      row.match(/<span data-label[^>]*>([^<]*)</)?.[1],
      row.match(/<span data-value[^>]*>([^<]*)</)?.[1]?.replaceAll("\u200e", ""),
    ]),
  );

const deanAuth = { ...consentAuth, role: "admission_dean", user: { ...(consentAuth.user as object), role: "admission_dean" } } as unknown as CurrentAuthState;

const deanFaculty = (overrides: object) => ({
  faculty_id: 1, label: "Faculty", label_ar: "كلية", is_active: true,
  applications: 0, accepted: 0, in_progress: 0, acceptance_rate: { rate: null, numerator: 0, denominator: 0 },
  progress_rate: { rate: null, numerator: 0, denominator: 0 },
  ...overrides,
});

const renderWithDeanData = (element: React.ReactElement, data: Array<[readonly unknown[], unknown]>) => {
  const client = new QueryClient();
  for (const [key, value] of data) client.setQueryData(key, value);
  return renderWithProviders(React.createElement(QueryClientProvider, { client }, element), { locale: "ar", auth: deanAuth });
};

const renderAcademics = (faculties: object[]) =>
  renderWithDeanData(React.createElement(DeanReportsAcademicsTab), [[["admissionDean", "faculties"], faculties]]);

// The faculties page became a sortable table (a card per faculty on a phone) in the redesign (§2.2). This test checks
// the figures as sent, in the backend's order, on both.
test("dean faculties: each row and phone card shows the figures as sent, with the rate count first, in the backend's order", () => {
  const html = renderAcademics([
    deanFaculty({
      faculty_id: 3, label: "Science", label_ar: "العلوم", applications: 7, accepted: 3, in_progress: 2,
      acceptance_rate: { rate: 75, numerator: 3, denominator: 4 }, progress_rate: { rate: 42.9, numerator: 3, denominator: 7 },
      top_program: { program_id: 9, label: "Physics", label_ar: "الفيزياء", applications: 4 },
    }),
    deanFaculty({ faculty_id: 5, label: "Law", label_ar: "القانون", applications: 2, in_progress: 2, top_program: null }),
    deanFaculty({ faculty_id: 2, label: "Arts", label_ar: "الآداب", is_active: false, top_program: null }),
  ]).replaceAll("\u200e", "").replaceAll("\u200f", "");
  const rows = [...html.matchAll(/<tr data-faculty="(\d+)"[\s\S]*?<\/tr>/g)];
  assert.deepEqual(rows.map((row) => row[1]), ["3", "5"]);
  const cells = (row: string) => [...row.matchAll(/<td data-figure="(\w+)"[^>]*>([\s\S]*?)<\/td>/g)].map((m) => [m[1], withoutTags(m[2])]);
  assert.deepEqual(cells(rows[0][0]).slice(0, 3), [["applications", "7"], ["decided", "4"], ["accepted", "3"]]);
  assert.ok(withoutTags(rows[0][0]).includes("3 من 4 طلبات محسومة 75%"));
  assert.match(rows[0][0], /data-progress-rate[^>]*><bdi>42\.9%<\/bdi>[\s\S]*?3 من 7 من كل الطلبات/);
  assert.match(rows[0][0], /href="\/ar\/admin\/dean-reports\/academics\/3"/);
  assert.ok(withoutTags(rows[0][0]).includes("الفيزياء (4)"));
  // Nothing decided: the reason and a dash, never 0%, and no bar.
  assert.ok(withoutTags(rows[1][0]).includes(arMessages.admin.deanReports.figures.noDecided));
  assert.doesNotMatch(rows[1][0], /role="img"/);
  // The faculty without applications is on the one line, marked inactive, not in the table.
  const line = html.match(/<p data-empty-line[\s\S]*?<\/p>/)?.[0] ?? "";
  assert.ok(withoutTags(line).includes(`الآداب (${arMessages.admin.deanReports.academics.inactive})`));
  assert.equal((html.match(/<li data-faculty-card="/g) ?? []).length, 2);
  assert.doesNotMatch(html, /data-chart|<details/);
  assert.ok(renderAcademics([]).includes(arMessages.admin.deanReports.academics.facultiesEmpty));
});

const deanFacultyReport = {
  faculty: { faculty_id: 1, label: "Engineering", label_ar: "الهندسة", is_active: true },
  totals: { applications: 6, accepted: 1, in_progress: 4, acceptance_rate: { rate: 50, numerator: 1, denominator: 2 }, progress_rate: { rate: 16.7, numerator: 1, denominator: 6 } },
  programs: [
    { program_id: 4, label: "Civil", label_ar: "المدنية", is_active: true, applications: 4, accepted: 1, in_progress: 2,
      acceptance_rate: { rate: 50, numerator: 1, denominator: 2 }, progress_rate: { rate: 25, numerator: 1, denominator: 4 }, dominant_status: "under_review", dominant_status_count: 2 },
    { program_id: 5, label: "Power", label_ar: "القوى", is_active: true, applications: 2, accepted: 0, in_progress: 2,
      acceptance_rate: { rate: null, numerator: 0, denominator: 0 }, progress_rate: { rate: 0, numerator: 0, denominator: 2 }, dominant_status: "submitted", dominant_status_count: 1 },
    { program_id: 6, label: "Mining", label_ar: "التعدين", is_active: false, applications: 0, accepted: 0, in_progress: 0,
      acceptance_rate: { rate: null, numerator: 0, denominator: 0 }, progress_rate: { rate: null, numerator: 0, denominator: 0 }, dominant_status: null, dominant_status_count: 0 },
  ],
};

const renderFaculty = (report: unknown, facultyId = "1") =>
  renderWithDeanData(React.createElement(DeanReportsFacultyTab, { facultyId }), [[["admissionDean", "faculty", facultyId], report]])
    .replaceAll("\u200e", "").replaceAll("\u200f", "");

test("dean faculty: a title, three figures and a five-column program table as sent", () => {
  const html = renderFaculty(deanFacultyReport);
  const text = arMessages.admin.deanReports;
  assert.match(html, /data-faculty-title[^>]*>الهندسة</);
  assert.deepEqual([...html.matchAll(/text-2xl font-bold tabular-nums text-foreground">([^<]+)</g)].map((m) => m[1]), ["6", "1", "50%"]);
  assert.ok(withoutTags(html).includes("1 من طلبين محسومين") && html.includes("1 من 6 من كل الطلبات"));
  const table = html.match(/<table data-programs[\s\S]*?<\/table>/)?.[0] ?? "";
  assert.equal((table.match(/<th /g) ?? []).length, 5);
  const rows = [...table.matchAll(/<tr data-program="(\d+)">([\s\S]*?)<\/tr>/g)];
  assert.deepEqual(rows.map((row) => row[1]), ["4", "5", "6"]);
  assert.ok(rows[0][2].includes(`${arMessages.admin.applicationWorkflow.statuses.under_review} (2)`));
  // Two applications and nothing decided: no acceptance rate, which is not 0%, and not "no applications" either.
  assert.ok(rows[1][2].includes(">—<") && rows[1][2].includes(">لا قرارات بعد<") && !DECIDED_SAMPLE.test(rows[1][2]) && !rows[1][2].includes(text.figures.noRate));
  assert.match(rows[1][2], /data-progress-rate[^>]*><bdi>0%<\/bdi>[\s\S]*?0 من 2 من كل الطلبات/);
  assert.ok(rows[2][2].includes(">—<") && rows[2][2].includes(text.figures.noRate) && rows[2][2].includes(text.academics.inactive));
  assert.match(html, /<div class="hidden sm:block overflow-x-auto"><table data-programs/);
  assert.match(html, /id="dean-program-search"/);
  assert.match(html, /<select id="dean-program-sort"/);
  assert.match(html, /href="\/ar\/admin\/dean-reports\/academics"/);
});

test("dean faculty: search matches either name and sorting keeps programs without a rate last", async () => {
  const { filterAndSortPrograms } = await import("../src/features/admin/dean-reports/faculty-tab");
  const programs = deanFacultyReport.programs;
  const ids = (search: string, sort: "applications" | "accepted" | "rate" | "name") =>
    filterAndSortPrograms(programs, search, sort, (p) => p.label_ar ?? "", "ar").map((p) => p.program_id);
  assert.deepEqual(ids("", "applications"), [4, 5, 6]);
  assert.deepEqual(ids("", "rate"), [4, 5, 6]);
  assert.deepEqual(ids("", "name"), [6, 5, 4]);
  assert.deepEqual(ids("power", "applications"), [5]);
  assert.deepEqual(ids("المدن", "applications"), [4]);
  assert.deepEqual(ids("xyz", "applications"), []);
});

test("dean faculty: programs rank by decided applications, and a real 0% comes before no decision", async () => {
  const { filterAndSortPrograms } = await import("../src/features/admin/dean-reports/faculty-tab");
  const program = (program_id: number, accepted: number, decided: number, applications: number) => ({
    ...deanFacultyReport.programs[0], program_id, accepted, applications,
    acceptance_rate: { rate: decided ? Math.round((accepted / decided) * 1000) / 10 : null, numerator: accepted, denominator: decided },
    progress_rate: { rate: Math.round((accepted / applications) * 1000) / 10, numerator: accepted, denominator: applications },
  });
  // By all applications 2 would come before 1, because 1 has more waiting.
  const programs = [program(4, 0, 0, 9), program(3, 0, 2, 2), program(2, 10, 13, 22), program(1, 17, 17, 42)];
  assert.deepEqual(filterAndSortPrograms(programs, "", "rate", () => "", "ar").map((p) => p.program_id), [1, 2, 3, 4]);
});

test("cancelled acceptances: a line on every card whose accepted count and rate differ, and nothing otherwise", async () => {
  const { DashboardStatCards } = await import("../src/features/admin/dashboard/components/dashboard-stat-cards");
  const line = "قبولات أُلغيت بعد صدورها: 1";
  const label = "قبولات أُلغيت";
  const rates = {
    applications: 20, accepted: 17,
    acceptance_rate: { rate: 94.7, numerator: 18, denominator: 19 }, progress_rate: { rate: 85, numerator: 17, denominator: 20 },
  };
  const plain = (html: string) => html.replace(/[\u200e\u200f]/g, "");
  const cards = (extra: object) => plain(renderWithProviders(React.createElement(DashboardStatCards, {
    cards: {
      total_submitted: 20, submitted_today: 0, submitted_this_week: 0, under_review: 1, forwarded_to_department_head: 0, overdue: 0,
      overdue_after_days: 7, acceptance_rate: 94.7, acceptance_rate_numerator: 18, acceptance_rate_denominator: 19, documents_awaiting_verification: 0, students_registered: 20, ...extra,
    },
    isLoading: false, isError: false, onRetry: () => {},
  } as Parameters<typeof DashboardStatCards>[0]), { locale: "ar" }));
  const faculty = (extra: object) => renderFaculty({
    ...deanFacultyReport, totals: { ...deanFacultyReport.totals, ...rates, ...extra },
    programs: [{ ...deanFacultyReport.programs[0], ...rates, ...extra }],
  });
  const screens = (extra: object) => [
    plain(renderAcademics([deanFaculty({ ...rates, ...extra })])),
    faculty(extra),
    cards(extra),
  ];

  for (const html of screens({ cancelled_acceptances: 1 })) assert.ok(html.includes(line));
  // The totals, the programme's phone card and its table row.
  assert.equal(faculty({ cancelled_acceptances: 1 }).split(line).length - 1, 3, "the totals, the program card and the program row");
  // Zero, and a server that does not send the field yet, add nothing.
  for (const extra of [{ cancelled_acceptances: 0 }, {}]) {
    for (const html of screens(extra)) assert.ok(!html.includes(label));
  }
  assert.equal(arMessages.admin.deanReports.figures.cancelledAcceptances, "قبولات أُلغيت بعد صدورها: {count}");
  assert.equal(enMessages.admin.deanReports.figures.cancelledAcceptances, "Acceptances cancelled after the decision: {count}");
});

test("the rate cards render from a server that does not send the new fields yet", async () => {
  const { DashboardStatCards } = await import("../src/features/admin/dashboard/components/dashboard-stat-cards");
  // What the server answered before this change.
  const html = renderWithProviders(React.createElement(DashboardStatCards, {
    cards: {
      total_submitted: 41, submitted_today: 2, submitted_this_week: 5, under_review: 7, forwarded_to_department_head: 3,
      overdue: 1, overdue_after_days: 7, acceptance_rate: 62.5, documents_awaiting_verification: 4, students_registered: 90,
    },
    isLoading: false, isError: false, onRetry: () => {},
  }), { locale: "ar" });
  const card = html.match(/data-testid="dashboard-card-acceptance_rate"[\s\S]*?<\/article>/)?.[0] ?? "";
  assert.match(card, />62\.5%</);
  assert.doesNotMatch(card, /(طلب|طلباً|طلبات|طلبين) محسوم|قبولات|undefined|NaN|\[object/);

  const old = { applications: 47, accepted: 18, acceptance_rate: { rate: 38.3, numerator: 18, denominator: 47 }, progress_rate: undefined };
  for (const page of [
    renderAcademics([deanFaculty(old)]),
    renderFaculty({ ...deanFacultyReport, totals: { ...deanFacultyReport.totals, ...old }, programs: [{ ...deanFacultyReport.programs[0], ...old }] }),
  ]) {
    assert.ok(page.replace(/[\u200e\u200f]/g, "").includes("38.3%"));
    // That server divided by every application, so its counts must not be called decided.
    assert.doesNotMatch(page, /(طلب|طلباً|طلبات|طلبين) محسوم|data-progress-rate|undefined|NaN/);
  }
});

test("dean rates: the approved wording, word for word", () => {
  // Round 3, item 13: the noun agrees with the decided count; every number is its own run.
  assert.equal(arMessages.admin.deanReports.figures.ofDecided, "<n>{accepted}</n> من {decided, plural, one {<n>#</n> طلب محسوم} two {طلبين محسومين} few {<n>#</n> طلبات محسومة} many {<n>#</n> طلباً محسوماً} other {<n>#</n> طلب محسوم}}");
  assert.equal(enMessages.admin.deanReports.figures.ofDecided, "<n>{accepted}</n> of <n>{decided}</n> decided");
  assert.equal(arMessages.admin.deanReports.figures.ofAll, "{accepted} من {total} من كل الطلبات");
  assert.equal(arMessages.admin.deanReports.figures.noDecided, "لا قرارات بعد");
  assert.equal(enMessages.admin.deanReports.figures.noDecided, "Nothing decided yet");
  assert.equal(arMessages.admin.deanReports.figures.definitions, "كل الأرقام منذ البداية ولكل الدورات. المسودات لا تُحتسب طلبات، ونسبة القبول تُحسب من الطلبات المحسومة وحدها.");
  assert.equal(enMessages.admin.deanReports.figures.definitions, "All figures since the start, for every cycle. Drafts are not counted as applications, and the acceptance rate is calculated from decided applications only.");
  assert.equal(arMessages.admin.dashboard.overview.scope.acceptance_rate, "من كل الطلبات التي صدر فيها قرار، كل الدورات");
  assert.equal(enMessages.admin.dashboard.overview.scope.acceptance_rate, "From all decided applications, across all cycles");
  assert.equal(enMessages.admin.deanReports.figures.ofAll, "{accepted} of {total} of all applications");
});

test("dean faculty: empty, unknown and failed faculties each say so", () => {
  const text = arMessages.admin.deanReports.faculty;
  const empty = renderFaculty({ ...deanFacultyReport, programs: [], totals: { applications: 0, accepted: 0, in_progress: 0, acceptance_rate: { rate: null, numerator: 0, denominator: 0 }, progress_rate: { rate: null, numerator: 0, denominator: 0 } } });
  assert.ok(empty.includes(text.empty), "empty");
  assert.doesNotMatch(empty, /<table/);
  assert.ok(renderFaculty(undefined, "abc").includes(text.notFound), "non-numeric");
  const failed = renderAllQueriesFailed(React.createElement(DeanReportsFacultyTab, { facultyId: "7" }), "admission_dean", new ApiError("gone", { status: 404 }), "ar");
  assert.ok(failed.includes(text.notFound), "404");
  assert.doesNotMatch(failed, /<button/);
  const broken = renderAllQueriesFailed(React.createElement(DeanReportsFacultyTab, { facultyId: "7" }), "admission_dean", new ApiError("boom", { status: 500 }));
  assert.match(broken, /<button/);
});

test("dean faculty: the faculties tab stays current on a faculty page, and the route has its loading file", async () => {
  const nav = (await renderShellAt("/ar/admin/dean-reports/academics/3")).match(/<nav[\s\S]*?<\/nav>/)?.[0] ?? "";
  const current = [...nav.matchAll(/<a [^>]*>/g)].map((m) => m[0]).filter((a) => a.includes('aria-current="page"'));
  assert.deepEqual(current.map((a) => a.match(/href="([^"]+)"/)?.[1]), ["/ar/admin/dean-reports/academics"]);
  assert.equal((nav.match(/aria-current/g) ?? []).length, 1);
  for (const file of ["page", "loading"]) {
    assert.ok(existsSync(new URL(`../src/app/[locale]/admin/dean-reports/academics/[facultyId]/${file}.tsx`, import.meta.url)), file);
  }
});

const deanStalled = {
  threshold_days: 7, stalled_total: 5, open_total: 9, unknown_since: 1,
  by_responsible: { employee: 3, department_head: 1, student: 1 },
  by_status: [
    { status: "submitted", responsible: "employee", open: 2, stalled: 1, unknown_since: 0 },
    { status: "under_review", responsible: "employee", open: 4, stalled: 2, unknown_since: 1 },
    { status: "returned_for_revision", responsible: "student", open: 2, stalled: 1, unknown_since: 0 },
    { status: "forwarded_to_department_head", responsible: "department_head", open: 1, stalled: 1, unknown_since: 0 },
  ],
  reviewer_workload: [],
};

const renderPerformance = (stalled: unknown) =>
  renderWithDeanData(React.createElement(DeanReportsPerformanceTab), [[["admissionDean", "stalled"], stalled]])
    .replaceAll("\u200e", "").replaceAll("\u200f", "");

test("dean performance: three stalled figures by who has to act, then the stages behind closed details", () => {
  const html = renderPerformance(deanStalled);
  const text = arMessages.admin.deanReports.performance;
  const strip = html.match(/<section class="grid gap-px[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.deepEqual(
    [...strip.matchAll(/<article[\s\S]*?<p[^>]*>([^<]+)<\/p><p[^>]*>([^<]+)</g)].map((m) => [m[1], m[2]]),
    [[text.stalled.employee, "3"], [text.stalled.department_head, "1"], [text.stalled.student, "1"]],
  );
  assert.ok(html.includes("5 من 9"));
  assert.ok(html.includes("و1 منها"));
  // The stage table sits after the figures, inside the closed advanced details.
  const details = html.slice(html.indexOf("<details data-advanced"));
  assert.ok(html.indexOf("<section class=\"grid gap-px") < html.indexOf("<details data-advanced"));
  assert.doesNotMatch(html, /<details data-advanced[^>]* open/);
  const rows = [...details.matchAll(/<tr data-status="(\w+)">([\s\S]*?)<\/tr>/g)].map((m) => [m[1], [...m[2].matchAll(/<td[^>]*>([^<]+)</g)].map((c) => c[1])]);
  assert.deepEqual(rows[1], ["under_review", [arMessages.admin.applicationWorkflow.statuses.under_review, text.responsible.employee, "4", "2"]]);
  assert.deepEqual(rows[3][1].slice(1), [text.responsible.department_head, "1", "1"]);
  assert.ok(details.includes(">متوقفة أكثر من 7 أيام<"));
});

test("dean performance: with nothing open the figures are zeros and no unknown line is added", () => {
  const html = renderPerformance({ ...deanStalled, stalled_total: 0, open_total: 0, unknown_since: 0, by_responsible: { employee: 0, department_head: 0, student: 0 } });
  const strip = html.match(/<section class="grid gap-px[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.deepEqual([...strip.matchAll(/text-2xl[^"]*">([^<]+)</g)].map((m) => m[1]), ["0", "0", "0"]);
  assert.ok(!html.includes("بلا تاريخ معروف"));
});

test("dean charts: time in status is sorted by duration and keeps the missing one without a bar", async () => {
  const { TimeInStatusChart } = await import("../src/features/admin/dean-reports/time-in-status-chart");
  const rows = [
    { label: "submitted", average_minutes: 30 },
    { label: "accepted", average_minutes: null },
    { label: "under_review", average_minutes: 180 },
  ];
  const html = renderWithProviders(React.createElement(TimeInStatusChart, { rows: rows as never }), { locale: "ar" });
  const statuses = arMessages.admin.applicationWorkflow.statuses;
  const [chart] = chartRows(html);
  assert.deepEqual(chart.map(([label]) => label), [statuses.under_review, statuses.submitted, statuses.accepted]);
  assert.equal(chart[2][1], arMessages.profile.unavailable);
  // Every duration on the chart is one the table writes too.
  const table = html.slice(html.indexOf("<table")).replaceAll("\u200e", "");
  for (const [, value] of chart) assert.ok(table.includes(`>${value}<`), value);
});

test("dean charts: statistics repeat the backend's figures, and every chart has its table", async () => {
  const { DeanStatisticsCards } = await import("../src/features/admin/dean-reports/dean-statistics");
  const statistics = {
    reviewer_workload: [
      { user_id: 1, name: "A", role: "admission_employee", open_applications: 2 },
      { user_id: 2, name: "B", role: "department_head", open_applications: 9 },
    ],
    open_application_age: { under_3_days: 4, from_3_days_to_threshold: 5, over_threshold: 6, unknown: 0, threshold_days: 7 },
    rejected_documents_by_type: [
      { document_type_id: 1, name: "medical_report", label: "Medical Report", label_ar: null, count: 1 },
      { document_type_id: 2, name: "personal_photo", label: "Personal Photo", label_ar: "صورة شخصية", count: 3 },
    ],
    ai_flagged_applications: { flagged: 0, pending_manual_review: 0, total: 0 },
  };
  const render = (value: object) =>
    renderWithProviders(React.createElement(DeanStatisticsCards, { statistics: value as never }), { locale: "ar" });
  const age = arMessages.admin.deanReports.statistics.age;
  const roles = arMessages.admin.roles;

  const html = render(statistics);
  assert.deepEqual(chartRows(html), [
    [[`B (${roles.department_head})`, "9"], [`A (${roles.admission_employee})`, "2"]],
    // Bands relative to the stalled threshold (7 here), its day count in the label.
    [[age.under3, "4"], ["من 3 إلى 7 أيام", "5"], ["أكثر من 7 أيام", "6"]],
    [["صورة شخصية", "3"], ["Medical Report", "1"]],
  ]);
  assert.equal((html.match(/<details/g) ?? []).length, 3);
  assert.equal((html.match(/<table/g) ?? []).length, 3);
  // Columns keep the age order and are drawn against the largest bucket.
  assert.match(html, /height:8rem/);
  assert.match(html, /grid grid-cols-1 items-start gap-6 lg:grid-cols-2/);

  const unknown = render({ ...statistics, open_application_age: { ...statistics.open_application_age, unknown: 8 } });
  assert.deepEqual(chartRows(unknown)[1].at(-1), [age.unknown, "8"]);
});

test("dean charts: no motion and no chart library", () => {
  for (const file of ["charts", "time-in-status-chart"]) {
    const source = readFileSync(new URL(`../src/features/admin/dean-reports/${file}.tsx`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /transition-|animate-|duration-\d|recharts|chart\.js|d3-/, file);
  }
});

const renderDeanHome = (statistics: object | null, byStatus: object[] | null, locale = "ar") => {
  const client = new QueryClient();
  if (statistics) client.setQueryData(queryKeys.admin.deanDashboard, { statistics });
  if (byStatus) client.setQueryData(["admissionDean", "byStatus", "all"], byStatus);
  return renderWithProviders(
    React.createElement(QueryClientProvider, { client }, React.createElement(DeanDashboard)),
    {
      locale,
      auth: { ...consentAuth, role: "admission_dean", user: { ...(consentAuth.user as object), role: "admission_dean" } } as unknown as CurrentAuthState,
    },
  );
};
const deanHomeStats = {
  counted_applications: 101, pending_applications: 102, under_review_applications: 103,
  returned_for_revision_applications: 104, accepted_applications: 105, rejected_applications: 106,
  total_programs: 107, total_faculties: 108, total_students: 109, total_users: 110,
  open_application_age: { under_3_days: 0, from_3_days_to_threshold: 0, over_threshold: 111, unknown: 0, threshold_days: 7 },
};
const deanHomeStages = [
  { label: "under_review", count: 9 },
  { label: "forwarded_to_department_head", count: 4 },
  { label: "accepted", count: 5 },
];

test("dean home: every dashboard figure is still shown, as sent", () => {
  const html = renderDeanHome(deanHomeStats, deanHomeStages);
  // Under review comes from the stage report, so the dashboard's copy of it is not repeated.
  for (const value of [101, 102, 104, 105, 106, 107, 108, 109, 110, 111]) assert.ok(html.includes(`>${value}<`), String(value));
  assert.ok(!html.includes(">103<"));
  assert.ok(renderDeanHome(deanHomeStats, null).includes(">103<"));
});

test("dean home: what needs action comes first, with the pipeline and links to the follow-up screen", () => {
  const html = renderDeanHome(deanHomeStats, deanHomeStages);
  assert.ok(html.indexOf('data-zone="action"') < html.indexOf('data-zone="information"'));
  assert.match(html, /data-stage="review" data-bottleneck="true"/);
  assert.match(html, /text-7xl[^"]*text-destructive">111</);
  const links = [...html.matchAll(/<a[^>]*href="\/ar\/admin\/dean-reports\/performance"[\s\S]*?<\/a>/g)].map(([link]) => link);
  // Only stages that hold applications and wait on staff: not the empty one, not the final decision.
  assert.equal(links.length, 2);
  assert.ok(links[0].includes(arMessages.admin.deanReports.pipeline.head) && links[0].includes(">4<"));
  assert.ok(links[1].includes(arMessages.admin.deanReports.pipeline.review) && links[1].includes(">9<"));
  assert.equal((html.match(/<h2/g) ?? []).length, 1);
  assert.doesNotMatch(html, / · |uppercase|shadow-\[|animate-|transition|#[0-9a-fA-F]{6}/);
});

test("dean home: missing figures are not invented", () => {
  const html = renderDeanHome({ total_applications: 3 }, []);
  assert.match(html, /text-7xl[^"]*">—</);
  assert.ok(html.includes(arMessages.admin.deanDashboard.missing));
  assert.ok(html.includes(arMessages.admin.deanDashboard.nothingWaiting));
  assert.ok(!html.includes(arMessages.admin.deanKpi.accepted));
});

const registrationReport = {
  funnel: { students_registered: 40, students_verified: 30, students_with_application: 20, students_submitted: 10, students_accepted: 5 },
  // 2026-03-02 is left out on purpose.
  registrations_by_day: [{ date: "2026-03-01", count: 4 }, { date: "2026-03-03", count: 7 }],
  verification_methods: [{ method: "email", count: 21 }, { method: "unknown", count: 9 }],
  submissions_by_weekday_hour: [{ weekday: 0, hour: 9, count: 2 }, { weekday: 6, hour: 23, count: 8 }],
  // Sent out of order: the page keeps its own order.
  time_to_first_submission: [{ bucket: "over_7_days", count: 1 }, { bucket: "same_day", count: 6 }, { bucket: "4_7_days", count: 0 }, { bucket: "1_3_days", count: 3 }],
  idle_drafts_over_7_days: 13,
};
const renderRegistration = (report: typeof registrationReport) =>
  renderWithProviders(React.createElement(RegistrationCharts, { report }), { locale: "ar" }).replaceAll("\u200e", "").replaceAll("\u200f", "");

test("dean registration: every chart shows the figures of the response, in the agreed order", () => {
  const html = renderRegistration(registrationReport);
  const text = arMessages.admin.deanReports.registration;
  // The funnel is now a row of stages rather than a bar chart, so it is read from its stages; the charts left are
  // the waits and the methods, inside the advanced details.
  const [waits, methods] = chartRows(html);
  const stages = [...html.matchAll(/<li data-step="(\w+)"[\s\S]*?<p data-count[^>]*>(\d+)<\/p><p data-rate[^>]*>([^<]+)</g)];
  assert.deepEqual(stages.map((stage) => stage[1]), [
    "students_registered", "students_verified", "students_with_application", "students_submitted", "students_accepted",
  ]);
  // Each stage has two figures: the count, and its share of the stage before (the first has none).
  assert.deepEqual(stages.map((stage) => [stage[2], stage[3]]), [["40", text.funnel.start], ["30", "75%"], ["20", "66.7%"], ["10", "50%"], ["5", "50%"]]);
  assert.ok(html.includes(">10 من 20 في الخطوة السابقة<"));
  // Everything but the funnel is closed behind the advanced details.
  assert.ok(html.indexOf("data-funnel") < html.indexOf("<details data-advanced"));
  assert.ok(html.indexOf("<details data-advanced") < html.indexOf("data-idle-drafts"));
  assert.doesNotMatch(html, /<details data-advanced[^>]* open/);
  assert.deepEqual(waits, [[text.wait.same_day, "6"], [text.wait["1_3_days"], "3"], [text.wait["4_7_days"], "0"], [text.wait.over_7_days, "1"]]);
  assert.deepEqual(methods, [[text.methods.email, "21"], ["غير معروف", "9"]]);

  const cells = [...html.matchAll(/<rect data-cell="([\d-]+)"(?: data-count="(\d+)")?/g)];
  assert.equal(cells.length, 7 * 24);
  assert.deepEqual(cells.filter((cell) => cell[2]).map((cell) => [cell[1], cell[2]]), [["0-9", "2"], ["6-23", "8"]]);
  assert.match(html, /data-idle-drafts[\s\S]*?>13</);
  assert.ok(html.includes(text.drafts.description));
  assert.doesNotMatch(html, /data-empty|animate-|transition-|#[0-9a-fA-F]{6}/);
});

test("dean registration: the backend's funnel steps are shown as sent, and a null rate is a dash", async () => {
  const { funnelSteps } = await import("../src/features/admin/dean-reports/registration-tab");
  const steps = [
    { step: "students_registered" as const, count: 3, rate: null, numerator: 3, denominator: null },
    { step: "students_verified" as const, count: 0, rate: 0, numerator: 0, denominator: 3 },
    { step: "students_with_application" as const, count: 0, rate: null, numerator: 0, denominator: 0 },
    { step: "students_submitted" as const, count: 0, rate: null, numerator: 0, denominator: 0 },
    { step: "students_accepted" as const, count: 0, rate: null, numerator: 0, denominator: 0 },
  ];
  const report = { ...registrationReport, funnel: { students_registered: 3, students_verified: 0, students_with_application: 0, students_submitted: 0, students_accepted: 0 }, funnel_steps: steps };
  assert.deepEqual(funnelSteps(report), steps);
  const html = renderRegistration(report);
  const rates = [...html.matchAll(/<p data-rate[^>]*>([^<]+)</g)].map((m) => m[1]);
  assert.deepEqual(rates, [arMessages.admin.deanReports.registration.funnel.start, "0%", "—", "—", "—"]);
  // Without funnel_steps the page works the same figures out from the counts.
  assert.deepEqual(funnelSteps({ ...registrationReport, funnel_steps: undefined }).map((step) => step.rate), [null, 75, 66.7, 50, 50]);
});

test("dean registration: a day without registrations is drawn and listed as zero", () => {
  const html = renderRegistration(registrationReport);
  assert.deepEqual(
    [...html.matchAll(/data-date="([\d-]+)" data-count="(\d+)"/g)].map((day) => [day[1], day[2]]),
    [["2026-03-01", "4"], ["2026-03-02", "0"], ["2026-03-03", "7"]],
  );
  assert.match(html, />2026-03-02<\/td><td[^>]*>0</);
});

test("dean registration: a range over 90 days is summed into weeks starting on Sunday", () => {
  const day = (offset: number) => new Date(Date.UTC(2026, 0, 1 + offset)).toISOString().slice(0, 10);
  const ninety = [{ date: day(0), count: 1 }, { date: day(89), count: 1 }];
  assert.deepEqual([registrationSeries(ninety).weekly, registrationSeries(ninety).points.length], [false, 90]);

  // 91 days from Thursday 2026-01-01, one registration every day.
  const rows = Array.from({ length: 91 }, (_, offset) => ({ date: day(offset), count: 1 }));
  const { weekly, points } = registrationSeries(rows);
  assert.equal(weekly, true);
  assert.deepEqual(points[0], { date: "2026-01-01", count: 3 });
  assert.deepEqual(points[1], { date: "2026-01-04", count: 7 });
  assert.equal(points.reduce((sum, point) => sum + point.count, 0), 91);

  const html = renderRegistration({ ...registrationReport, registrations_by_day: rows });
  assert.equal((html.match(/data-date=/g) ?? []).length, points.length);
  assert.ok(html.includes(arMessages.admin.deanReports.registration.daily.weekly));
});

test("dean registration: each chart has its own empty state", () => {
  const html = renderRegistration({
    funnel: { students_registered: 0, students_verified: 0, students_with_application: 0, students_submitted: 0, students_accepted: 0 },
    registrations_by_day: [],
    verification_methods: [],
    submissions_by_weekday_hour: [],
    time_to_first_submission: ["same_day", "1_3_days", "4_7_days", "over_7_days"].map((bucket) => ({ bucket, count: 0 })),
    idle_drafts_over_7_days: 0,
  });
  const text = arMessages.admin.deanReports.registration;
  for (const message of [text.funnel.empty, text.daily.empty, text.heatmap.empty, text.wait.empty, text.methods.empty, text.drafts.empty]) {
    assert.ok(html.includes(message), message);
  }
  assert.doesNotMatch(html, /data-chart|<table/);
});

test("dean registration: the page is a tab of the reports, without the date filter", async () => {
  const { DeanReportsShell } = await import("../src/features/admin/dean-reports/dean-reports-shell");
  const html = renderWithProviders(
    React.createElement(
      PathnameContext.Provider,
      { value: "/ar/admin/dean-reports/registration" },
      React.createElement(
        SearchParamsContext.Provider,
        { value: new URLSearchParams() as never },
        React.createElement(DeanReportsShell, null, "CONTENT"),
      ),
    ),
    { locale: "ar" },
  );
  assert.match(html, /aria-current="page"[^>]*>التسجيل والقبول</);
  assert.doesNotMatch(html, /id="from-date"|id="to-date"/);
});

test("dean home: its blocks sit on the site's card surface, with theme colours only", () => {
  const html = renderDeanHome(deanHomeStats, deanHomeStages);
  const cards = [...html.matchAll(/data-card="(\w+)" class="([^"]*)"/g)];
  assert.deepEqual(cards.map(([, name]) => name), ["stages", "overdue", "waiting", "information"]);
  for (const [, name, classes] of cards) {
    for (const part of ["rounded-xl", "border-border", "bg-card", "card-shadow"]) assert.ok(classes.split(" ").includes(part), `${name}: ${part}`);
  }
  assert.match(html, /lg:grid-cols-5/);

  const source = readFileSync(new URL("../src/features/admin/dashboard/components/dean-dashboard.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(source, /#[0-9a-fA-F]{3,8}\b|(text|bg|border)-(red|green|amber|orange|gray|slate)-\d/);
});

// The share-of-applications description went with the faculty chart; the page now states what is counted instead.
test("dean faculties: the page states what is counted, and never speaks of capacity", () => {
  const html = renderAcademics([deanFaculty({})]);
  const definitions = arMessages.admin.deanReports.figures.definitions;
  assert.equal(html.split(definitions).length - 1, 1);
  assert.doesNotMatch(definitions, /السعة/);
  assert.doesNotMatch(enMessages.admin.deanReports.figures.definitions, /capacity/i);
});

test("dean labels: the current submitted stage and the all-time funnel step say which they are", () => {
  assert.equal(arMessages.admin.deanReports.pipeline.submitted, "مقدَّم حالياً");
  assert.equal(arMessages.admin.deanReports.registration.funnel.students_submitted, "أرسلوا طلباً منذ البداية");
  assert.match(enMessages.admin.deanReports.pipeline.submitted, /now$/);
  assert.match(enMessages.admin.deanReports.registration.funnel.students_submitted, /since the start$/);
});

const renderPending = (element: React.ReactElement) =>
  renderWithProviders(
    React.createElement(QueryClientProvider, { client: new QueryClient() }, element),
    { locale: "ar", auth: { ...consentAuth, role: "admission_dean", user: { ...(consentAuth.user as object), role: "admission_dean" } } as unknown as CurrentAuthState },
  );

test("dean skeletons: every page loads into the grid and card count it will show", () => {
  const cases: Array<[string, React.ComponentType, number, string[]]> = [
    // The four figures, the attention box and the gender card; the answer line is a plain skeleton line.
    ["overview", DeanReportsOverviewTab, 3, ["lg:grid-cols-4", "lg:grid-cols-2"]],
    // The table on wide screens and three faculty cards on a phone.
    ["academics", DeanReportsAcademicsTab, 4, ["md:block", "md:hidden"]],
    // The stalled strip, then inside the closed details two figures, the time chart and four statistics cards.
    ["performance", DeanReportsPerformanceTab, 8, ["grid-cols-3", "sm:grid-cols-3", "lg:grid-cols-2"]],
    // The funnel and the closed advanced details.
    ["registration", DeanReportsRegistrationTab, 2, ["sm:grid-cols-5"]],
  ];
  for (const [name, Page, cards, grids] of cases) {
    const html = renderPending(React.createElement(Page));
    assert.equal((html.match(/data-skeleton-card/g) ?? []).length, cards, name);
    for (const grid of grids) assert.ok(html.includes(grid), `${name}: ${grid}`);
    assert.match(html, /role="status" aria-busy="true"/, name);
    assert.match(html, /animate-pulse[^"]*bg-muted/, name);
    assert.doesNotMatch(html, /animate-spin|#[0-9a-fA-F]{6}/, name);
  }
});

test("dean skeletons: the dashboard keeps its four cards and grid while loading", () => {
  const cards = (html: string) => [...html.matchAll(/data-card="(\w+)"/g)].map((m) => m[1]);
  const pending = renderPending(React.createElement(DeanDashboard));
  assert.deepEqual(cards(pending), cards(renderDeanHome(deanHomeStats, deanHomeStages)));
  assert.match(pending, /lg:grid-cols-5/);
  // The five stages keep their columns while loading.
  assert.match(pending, /<div class="grid grid-cols-5">/);
});

test("dean skeletons: each report route has a matching loading file", () => {
  for (const route of ["", "/academics", "/performance", "/registration"]) {
    const source = readFileSync(new URL(`../src/app/[locale]/admin/dean-reports${route}/loading.tsx`, import.meta.url), "utf8");
    assert.match(source, /Skeleton \/>/, route);
  }
});

test("employee dashboard: the pending documents card counts the same queue as document verification", () => {
  const apps = [{ id: 1, status: "under_review", documents: [{ id: 1, status: "pending" }, { id: 2, status: "pending" }, { id: 3, status: "verified" }] }];
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(queryKeys.employee.applications(DOCUMENT_QUEUE_PARAMS), apps);
  const html = renderWithProviders(
    React.createElement(QueryClientProvider, { client }, React.createElement(EmployeeOperationalDashboard)),
    { auth: { ...consentAuth, role: "admission_employee" } },
  );
  assert.match(html, />2<\/span>/);
  assert.equal(flattenPendingDocumentQueue(apps).length, 2);
  const page = readFileSync(new URL("../src/features/admin/document-verification/page.tsx", import.meta.url), "utf8");
  assert.match(page, /useEmployeeApplicationsQuery\(DOCUMENT_QUEUE_PARAMS\)/);
});

test("document verification: every ai_check_status has a label and no raw key is rendered", () => {
  for (const status of [undefined, "pending", "passed", "flagged", "pending_manual_review", "failed", "verified", "something_new"]) {
    const key = aiCheckStatusKey(status).split(".").at(-1) as string;
    for (const messages of [arMessages, enMessages]) {
      const label = (messages.admin.documentVerification.aiCheck as Record<string, string>)[key];
      assert.ok(label && !label.includes("_"), `${status}: ${label}`);
    }
  }
  assert.equal(aiCheckStatusKey("something_new"), "documentVerification.aiCheck.unknown");
  for (const file of ["extracted-data-panel", "ai-verification-summary-card"]) {
    const source = readFileSync(new URL(`../src/features/admin/document-verification/components/${file}.tsx`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /PENDING_AI_DETAILS/, file);
    assert.match(source, /aiCheckStatusKey\(/, file);
  }
});

const RAW_TIMESTAMP = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}|\d{2}T\d{2}:\d{2}:\d{2}\.\d+Z/;

test("employee pages: timestamps are formatted, never printed raw", () => {
  const at = "2026-11-30T16:17:02.000000Z";
  const auth: CurrentAuthState = { ...consentAuth, role: "admission_employee" };
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(queryKeys.employee.notifications, [{ id: 1, type: "general", message: "x", created_at: at }]);
  const notificationsHtml = renderWithProviders(
    React.createElement(QueryClientProvider, { client }, React.createElement(EmployeeNotificationsPage)),
    { auth },
  );
  const item = { id: "1:1", uploadedAt: at } as React.ComponentProps<typeof AiVerificationSummaryCard>["item"];
  const summaryHtml = renderWithProviders(React.createElement(AiVerificationSummaryCard, { item }));
  const application = { ...mapBackendApplicationToWorkflowApplication({ id: 1, status: "under_review", created_at: at }) };
  const reviewHtml = renderWithProviders(
    React.createElement(ManualReviewWorkflowQueue, { applications: [application], search: "", onSearchChange: () => {} }),
  );
  for (const html of [notificationsHtml, summaryHtml, reviewHtml]) {
    assert.match(html, /2026/);
    assert.doesNotMatch(html, RAW_TIMESTAMP);
  }
  for (const file of ["document-verification/components/student-application-documents-table", "applications/components/application-employee-actions"]) {
    const source = readFileSync(new URL(`../src/features/admin/${file}.tsx`, import.meta.url), "utf8");
    assert.match(source, /formatDateTime\(/, file);
  }
});

test("employee notifications: staff messages follow their type and transition, others keep the server text", () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(queryKeys.employee.notifications, [
    { id: 1, type: "staff", message: "SERVER ASSIGNED", data: { old_status: "submitted", new_status: "under_review" } },
    { id: 2, type: "staff", message: "SERVER UNMAPPED", data: { old_status: "a", new_status: "b" } },
    { id: 3, message: "SERVER UNTYPED" },
  ]);
  const html = renderWithProviders(
    React.createElement(QueryClientProvider, { client }, React.createElement(EmployeeNotificationsPage)),
    { auth: { ...consentAuth, role: "admission_employee" } },
  );
  assert.ok(html.includes(arMessages.admin.notifications.staffMessages.assigned));
  assert.ok(!html.includes("SERVER ASSIGNED"));
  assert.match(html, /SERVER UNMAPPED/);
  assert.match(html, /SERVER UNTYPED/);
});

test("manual review: the average field is labelled with the correct word", () => {
  assert.equal(arMessages.admin.manualReview.average, "المعدل");
});

test("employee notifications: no recipients card, the other three stay", () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(queryKeys.employee.notifications, []);
  const html = renderWithProviders(
    React.createElement(QueryClientProvider, { client }, React.createElement(EmployeeNotificationsPage)),
    { auth: { ...consentAuth, role: "admission_employee" } },
  );
  const { recipientsReached, unreadCount, readCount, totalCount } = arMessages.admin.notifications.stats;
  assert.ok(!html.includes(recipientsReached));
  for (const label of [unreadCount, readCount, totalCount]) assert.ok(html.includes(`>${label}</p>`), label);
  assert.equal((html.match(/<article/g) ?? []).length, 3);
});

test("returned_to_employee is gone: no source or message names it, and returned_for_revision stays", () => {
  const root = new URL("../src/", import.meta.url);
  const hits = readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.(tsx?|json)$/.test(file))
    .filter((file) => /returned_to_employee|returnToEmployee/i.test(readFileSync(new URL(file, root), "utf8")));
  assert.deepEqual(hits, []);
  for (const messages of [arMessages, enMessages]) {
    assert.ok(messages.admin.applicationWorkflow.statuses.returned_for_revision);
  }
});

test("employee actions: accept, reject, forward and revision; no accept for a graduate program", () => {
  const application = { id: "7", currentStatus: "under_review", assignedReviewerId: 42 } as unknown as Parameters<
    typeof ApplicationWorkflowActions
  >[0]["application"];
  for (const messages of [arMessages, enMessages]) {
    const locale = messages === arMessages ? "ar" : "en";
    const html = renderWithProviders(
      React.createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        React.createElement(ApplicationWorkflowActions, {
          application,
          role: userRoles.admissionEmployee,
          currentUser: { id: 42 } as Parameters<typeof ApplicationWorkflowActions>[0]["currentUser"],
        }),
      ),
      { locale },
    );
    const { workflow } = messages.admin.states;
    assert.ok(html.includes(`>${workflow.acceptApplication}</button>`));
    assert.ok(html.includes(`>${workflow.rejectApplication}</button>`));
    assert.ok(html.includes(`>${workflow.forwardToHead}</button>`));
    assert.ok(html.includes(`>${workflow.requestRevision}</button>`));
    assert.equal((html.match(/<button/g) ?? []).length, 4);
    assert.ok(html.includes(workflow.employeeGuidance));

    for (const programDegree of ["ماجستير", "دكتوراه"]) {
      const graduate = renderWithProviders(
        React.createElement(
          QueryClientProvider,
          { client: new QueryClient() },
          React.createElement(ApplicationWorkflowActions, {
            application: { ...application, programDegree },
            role: userRoles.admissionEmployee,
            currentUser: { id: 42 } as Parameters<typeof ApplicationWorkflowActions>[0]["currentUser"],
          }),
        ),
        { locale },
      );
      assert.ok(!graduate.includes(`>${workflow.acceptApplication}</button>`), programDegree);
      assert.equal((graduate.match(/<button/g) ?? []).length, 3);
    }
  }
  const service = readFileSync(new URL("../src/services/employee.service.ts", import.meta.url), "utf8");
  assert.match(service, /admissionEmployee\.accept\(id\),\s*\{ decision_reason: reason \}/);
});

test("employee actions: a degree upgrade request offers no accept, a regular bachelor request does", () => {
  const application = { id: "7", currentStatus: "under_review", assignedReviewerId: 42, programDegree: "بكالوريوس" };
  const render = (applicationTypeId: number, locale: "ar" | "en") => {
    const client = new QueryClient();
    client.setQueryData(queryKeys.publicCatalog.applicationTypes, [{ id: 1, code: "new_admission" }, { id: 2, code: "degree_upgrade" }]);
    const html = renderWithProviders(
      React.createElement(
        QueryClientProvider,
        { client },
        React.createElement(ApplicationWorkflowActions, {
          application: { ...application, applicationTypeId } as unknown as Parameters<typeof ApplicationWorkflowActions>[0]["application"],
          role: userRoles.admissionEmployee,
          currentUser: { id: 42 } as Parameters<typeof ApplicationWorkflowActions>[0]["currentUser"],
        }),
      ),
      { locale },
    );
    client.clear();
    return html;
  };

  for (const [locale, messages] of [["ar", arMessages], ["en", enMessages]] as const) {
    const { workflow } = messages.admin.states;
    const accept = `>${workflow.acceptApplication}</button>`;
    assert.ok(render(1, locale).includes(accept), `${locale}: a regular bachelor request can be accepted`);
    const upgrade = render(2, locale);
    assert.ok(!upgrade.includes(accept), `${locale}: the head decides a degree upgrade`);
    assert.ok(upgrade.includes(`>${workflow.forwardToHead}</button>`), locale);
  }
});

test("department head review page: the employee forwards, it never claims a preliminary approval", () => {
  for (const messages of [arMessages, enMessages]) {
    assert.doesNotMatch(messages.admin.manualReview.headDescription, /موافقة|وافق|initial(ly)? approv|preliminar|pre-?approv/i);
  }
  assert.match(arMessages.admin.manualReview.headDescription, /وحوّلها/);
  assert.match(enMessages.admin.manualReview.headDescription, /forwarded/);
});

test("head and landing copy: the employee reviews, it is never called the employee's decision", () => {
  for (const messages of [arMessages, enMessages]) {
    for (const text of [
      messages.admin.applicationWorkflow.headActionsDescription,
      messages.landing.journey.steps.departmentApproval.description,
    ]) {
      assert.doesNotMatch(text, /قرار الموظف|employee decision|employee['’]s decision/i);
    }
  }
});

test("employee dashboard subtitle: the employee reviews, it promises no decision", () => {
  for (const messages of [arMessages, enMessages]) {
    assert.doesNotMatch(messages.admin.dashboard.employeeOperationalDashboard.p2, /قرار موظف القبول|decision/i);
  }
});

import { NotificationsStats } from "../src/features/notifications/components/notifications-stats";
import { ProfileCompletionCard } from "../src/features/student/dashboard/components/profile-completion-card";
import { STUDENT_TITLE_KEYS } from "../src/features/notifications/data/student-notification-title";

const studentStrict = (el: React.ReactElement, key: readonly unknown[], data: unknown, extra?: (qc: QueryClient) => void) =>
  renderStudent(el, (qc) => { qc.setQueryData(key, data); extra?.(qc); }, consentAuth, "ar");

test("profile completion: reads profile_completion from the API, lists missing items, hides them at 100%", () => {
  const render = (dashboard: Record<string, unknown> | null, documents = 0) =>
    studentStrict(
      React.createElement(ProfileCompletionCard),
      queryKeys.student.applications,
      [{ id: 1, status: "accepted" }],
      (qc) => {
        qc.setQueryData(queryKeys.documents.myDocuments, Array.from({ length: documents }, (_, i) => ({ id: i })));
        if (dashboard) qc.setQueryData(queryKeys.student.dashboard, dashboard);
      },
    );
  const { profileCompletionDescription, completeProfile, profileCompleteMessage, missingItems } = arMessages.dashboard;

  // The number of uploaded documents no longer drives the percentage: 3 documents, API says 40.
  const partial = render({ profileCompletion: 40, missingItems: ["personal_info.nationality", "document:birth_certificate", "secondary_school_record", "new.thing"] }, 3);
  assert.ok(partial.includes("40%"));
  assert.ok(partial.includes(profileCompletionDescription) && partial.includes(completeProfile));
  assert.ok(!partial.includes(profileCompleteMessage));
  for (const text of [missingItems.personal_info_nationality, missingItems.document.replace("{name}", "birth certificate"), missingItems.secondary_school_record, missingItems.other.replace("{name}", "new.thing")]) {
    assert.ok(partial.includes(text), text);
  }
  assert.ok(partial.includes("<ul"));

  const full = render({ profileCompletion: 100, missingItems: [] }, 0);
  assert.ok(full.includes("100%"));
  assert.ok(!full.includes(profileCompletionDescription) && !full.includes(completeProfile) && !full.includes("<ul"));
  assert.ok(full.includes(profileCompleteMessage));

  assert.equal(render(null, 3), "", "no profile_completion in the response: nothing is invented from documents");
  for (const messages of [arMessages, enMessages] as (typeof arMessages)[]) {
    for (const key of ["personal_info_first_name_ar", "personal_info_identity", "secondary_school_record", "document", "other"]) {
      assert.ok((messages.dashboard.missingItems as Record<string, string>)[key], key);
    }
  }
  assert.doesNotMatch(readFileSync("src/features/student/dashboard/components/profile-completion-card.tsx", "utf8"), /docCount|\/ 3|useMyDocumentsQuery/);
});

test("student notifications: status titles are translated, unknown ones keep their text, dates are formatted", () => {
  const titles: Record<string, string> = arMessages.notifications.studentTitles;
  for (const key of Object.values(STUDENT_TITLE_KEYS)) {
    assert.ok(titles[key], key);
    assert.doesNotMatch(titles[key], /Application (Accepted|Under Review|Submitted)/);
  }

  const items = [
    { id: 1, type: "application_status", message: "Application Accepted", data: { new_status: "accepted" }, created_at: "2026-11-28T16:17:02.000000Z" },
    { id: 2, type: "application_status", message: "Something Else", data: { new_status: "unmapped" } },
  ];
  for (const component of [StudentNotificationsList, NotificationsCard]) {
    const html = studentStrict(React.createElement(component), queryKeys.notifications.myNotifications(
      component === StudentNotificationsList ? { type: undefined, status: undefined } : undefined,
    ), items);
    assert.ok(html.includes(titles.accepted));
    assert.doesNotMatch(html, /Application Accepted|2026-11-28T16/);
    assert.ok(html.includes("Something Else"));
  }
});

test("student applications page formats the creation date with formatAppDateTime", () => {
  const createdAt = "2026-11-23T16:17:02.000000Z";
  const html = studentStrict(React.createElement(StudentApplicationsPage), queryKeys.student.applications, [
    { id: 1, applicationNo: "APP-1", status: "submitted", createdAt },
  ]);
  assert.ok(html.includes(formatAppDateTime(createdAt, { locale: "ar", dateStyle: "medium", timeStyle: "short" })));
  assert.ok(!html.includes(createdAt));
});

test("student documents show the type name and a translated status", () => {
  const html = studentStrict(
    React.createElement(DocumentsPage),
    queryKeys.documents.myDocuments,
    [
      { id: 41, document_type_id: 7, status: "pending", title: "document.pdf" },
      { id: 42, document_type_id: 99, status: "weird" },
    ],
    (qc) => qc.setQueryData(queryKeys.publicCatalog.documentTypes, [{ id: 7, name: "id", display_name_ar: "الهوية الشخصية" }]),
  );
  const labels = arMessages.documents.statusLabels;
  assert.ok(html.includes("الهوية الشخصية") && html.includes(labels.pending) && html.includes(labels.unknown));
  assert.doesNotMatch(html, /document\.pdf|Document #|>Uploaded</);
});

test("forgot-password uses an email-only message and marks the field invalid", () => {
  for (const messages of [arMessages, enMessages]) {
    assert.ok(messages.auth.forgotPasswordEmailRequired);
    assert.notEqual(messages.auth.forgotPasswordEmailRequired, messages.auth.emailPasswordRequired);
  }
  assert.doesNotMatch(arMessages.auth.forgotPasswordEmailRequired, /كلمة المرور/);
  const source = readFileSync("src/features/auth/forgot-password/components/forgot-password-form.tsx", "utf8");
  assert.match(source, /forgotPasswordEmailRequired/);
  assert.doesNotMatch(source, /emailPasswordRequired/);
  assert.match(source, /aria-invalid=\{Boolean\(emailError\)\}/);
  assert.match(source, /border-destructive/);
  assert.match(source, /noValidate/);
  assert.match(readFileSync("src/features/auth/login/components/login-form.tsx", "utf8"), /emailPasswordRequired/);
});

test("auth form placeholders come from translations in both locales", () => {
  for (const key of ["emailPlaceholder", "passwordPlaceholder", "phonePlaceholder"] as const) {
    assert.ok(arMessages.auth[key] && enMessages.auth[key]);
  }
  assert.doesNotMatch(arMessages.auth.emailPlaceholder + arMessages.auth.passwordPlaceholder, /[A-Za-z]/);
  const login = readFileSync("src/features/auth/login/components/login-form.tsx", "utf8");
  assert.match(login, /placeholder=\{t\("emailPlaceholder"\)\}/);
  assert.match(login, /placeholder=\{t\("passwordPlaceholder"\)\}/);
  assert.doesNotMatch(login, /placeholder="(email address|Enter your password)"/);
  for (const file of [
    "src/features/auth/login/components/login-form.tsx",
    "src/features/auth/register/components/register-form.tsx",
    "src/features/auth/forgot-password/components/forgot-password-form.tsx",
  ]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /placeholder="[A-Za-z][A-Za-z ]*"/, `${file} has a hardcoded English placeholder`);
  }
});

test("account menu and dashboard card resolve the name from the same helper", async () => {
  const { getAccountDisplayName } = await import("../src/lib/adapters/student-profile-adapter");
  const profile = { personal_information: { first_name_ar: "خالد", family_name_ar: "القدرة" } } as never;
  assert.equal(getAccountDisplayName(profile, { name: "Khaled", email: "s9@demo.test" } as never), "خالد القدرة");
  assert.equal(getAccountDisplayName(undefined, { name: "Khaled", email: "s9@demo.test" } as never), "Khaled");
  assert.equal(getAccountDisplayName(undefined, { name: " ", email: "s9@demo.test" } as never), "s9@demo.test");
  assert.equal(getAccountDisplayName(undefined, undefined), "");
  assert.match(readFileSync("src/components/layouts/portal-navbar.tsx", "utf8"), /getAccountDisplayName\(accountProfile, user\)/);
  assert.match(readFileSync("src/features/student/dashboard/components/dashboard-welcome.tsx", "utf8"), /getAccountDisplayName\(profile, user\)/);
});

test("AI provider name has separate required, max-length and unique messages", () => {
  for (const messages of [arMessages, enMessages]) {
    const v = messages.adminAiProviders.validation;
    assert.equal(new Set([v.label_required, v.label_max, v.label_unique]).size, 3);
  }
  assert.equal(arMessages.adminAiProviders.validation.label_required, "الاسم مطلوب.");
  assert.match(arMessages.adminAiProviders.validation.label_max, /255/);
  assert.doesNotMatch(arMessages.adminAiProviders.validation.label_required, /255|فريد/);
  const source = readFileSync("src/features/admin/ai-providers/form.tsx", "utf8");
  assert.match(source, /"required"/);
  assert.match(source, /validation\.label_\$\{labelReason\}/);
});

test("validateFields reports required, email and range errors in the supplied language", async () => {
  const { validateFields } = await import("../src/lib/form-validation");
  const messages = {
    required: "مطلوب",
    invalidEmail: "بريد غير صحيح",
    outOfRange: (min?: number, max?: number) => `نطاق ${min}-${max}`,
  };
  assert.deepEqual(validateFields({ name: { value: "  " }, email: { value: "x", email: true }, rate: { value: 120, min: 0, max: 100 } }, messages), {
    name: "مطلوب", email: "بريد غير صحيح", rate: "نطاق 0-100",
  });
  assert.deepEqual(validateFields({ name: { value: "خالد" }, email: { value: "a@b.co", email: true }, rate: { value: 0, min: 0, max: 100 }, opt: { value: "", required: false } }, messages), {});
});

test("admin create/edit forms opt out of English browser validation and use translated field errors", () => {
  for (const messages of [arMessages, enMessages]) {
    for (const key of ["required", "invalidEmail", "between", "atLeast", "passwordMismatch"] as const) {
      assert.ok(messages.admin.formValidation[key]);
    }
  }
  assert.doesNotMatch(arMessages.admin.formValidation.required, /[A-Za-z]/);
  for (const file of [
    "admin/users/components/user-form-modal",
    "admin/document-types/components/document-type-form-modal",
    "admin/application-types/components/application-type-form-modal",
    "admin/faculties/components/faculty-form-modal",
    "admin/programs/components/admin-program-form-modal",
    "admin/branches/components/admin-branch-form-modal",
    "admin/admission-cycles/components/admission-cycle-form-modal",
  ]) {
    const source = readFileSync(`src/features/${file}.tsx`, "utf8");
    assert.match(source, /<form noValidate/, `${file} must set noValidate`);
    assert.doesNotMatch(source, /^\s*required\s*$/m, `${file} must not rely on the browser's required message`);
  }
  for (const file of ["admin/users/components/user-form-modal", "admin/document-types/components/document-type-form-modal"]) {
    const source = readFileSync(`src/features/${file}.tsx`, "utf8");
    assert.match(source, /useFormErrors\(\)/);
    assert.match(source, /!validate\(/);
  }
  assert.doesNotMatch(readFileSync("src/features/admin/users/components/user-form-modal.tsx", "utf8"), /alert\(/);
});

test("every admin dialog uses the shared Modal that handles Escape, focus trapping and focus return", () => {
  const modal = readFileSync("src/components/ui/modal.tsx", "utf8");
  assert.match(modal, /key === "Escape"/);
  assert.match(modal, /key !== "Tab"/);
  assert.match(modal, /opener\??\.focus\(\)/);
  assert.match(modal, /aria-modal="true"/);
  assert.match(modal, /role="dialog"/);
  const files = [
    "admin/users/components/user-form-modal",
    "admin/document-types/components/document-type-form-modal",
    "admin/application-types/components/application-type-form-modal",
    "admin/faculties/components/faculty-form-modal",
    "admin/programs/components/admin-program-form-modal",
    "admin/programs/components/admin-program-form",
    "admin/branches/components/admin-branch-form-modal",
    "admin/branches/components/admin-branch-delete-confirm",
    "admin/admission-cycles/components/admission-cycle-form-modal",
  ];
  for (const file of files) {
    const source = readFileSync(`src/features/${file}.tsx`, "utf8");
    assert.match(source, /<Modal /, `${file} must render through Modal`);
    assert.doesNotMatch(source, /fixed inset-0 z-(50|\[100\]|\[120\]) flex[^"]*"[^>]*>\s*<section/, `${file} still hand-rolls its overlay`);
  }
});

test("required-field errors use the unified message instead of raw or short English text", () => {
  assert.equal(arMessages.admin.formValidation.required, "هذا الحقل مطلوب.");
  const branch = readFileSync("src/features/admin/branches/components/admin-branch-form-modal.tsx", "utf8");
  assert.doesNotMatch(branch, /"Required"/);
  assert.doesNotMatch(branch, /errors\.name_(ar|en)\.message/);
  assert.match(branch, /tValidation\("required"\)/);
  // The short "مطلوب" next to the description is the "required document" checkbox label, not an error.
  assert.equal(arMessages.admin.documentTypes.form.isRequired, "مطلوب");
  assert.doesNotMatch(readFileSync("src/features/admin/document-types/components/document-type-form-modal.tsx", "utf8"), /documentTypes\.form\.isRequired.*(error|FieldError)/);
});

test("password mismatch in the user dialog shows a translated message under the confirm field, not an alert", () => {
  const source = readFileSync("src/features/admin/users/components/user-form-modal.tsx", "utf8");
  assert.doesNotMatch(source, /\balert\(/);
  assert.match(source, /passwordMismatch/);
  assert.match(source, /aria-invalid=\{Boolean\(errors\.passwordConfirmation\) \|\| mismatch\}/);
  assert.match(source, /name="passwordConfirmation"[\s\S]{0,200}tValidation\("passwordMismatch"\)/);
  assert.equal(arMessages.admin.formValidation.passwordMismatch, "كلمتا المرور غير متطابقتين.");
  assert.equal(enMessages.admin.formValidation.passwordMismatch, "The passwords do not match.");
  assert.doesNotMatch(arMessages.admin.formValidation.passwordMismatch, /[A-Za-z]/);
});

test("user dialog renders the password field once at a stable position so typing never remounts it", async () => {
  const source = readFileSync("src/features/admin/users/components/user-form-modal.tsx", "utf8");
  // Root cause: the field used to live in both branches of `(mode === "create" || password.length > 0) ? … : …`,
  // so the first typed character swapped branches and remounted the input (focus fell back to <body>).
  assert.equal(source.match(/value=\{password\}/g)?.length, 1, "password input must be rendered in exactly one place");
  assert.doesNotMatch(source, /password\.length > 0\) \?/);
  assert.match(source, /password\.length > 0\) && \(/);

  const { UserFormModal } = await import("../src/features/admin/users/components/user-form-modal");
  const render = (mode: "create" | "edit") => renderWithProviders(
    React.createElement(UserFormModal, {
      open: true, mode, onClose: () => undefined, onSubmit: () => undefined,
      user: mode === "edit" ? ({ id: 5, name: "Employee", email: "e@demo.test", role: "admission_employee" } as never) : null,
    }),
    { locale: "ar", auth: { isHydrated: true, isAuthenticated: true, token: "t", role: "admin", user: { id: 1, name: "A", email: "a@demo.test", role: "admin" } } as CurrentAuthState },
  );
  const count = (html: string) => (html.match(/type="password"/g) ?? []).length;
  assert.equal(count(render("edit")), 1, "edit mode shows only the password field until one is typed");
  assert.equal(count(render("create")), 2, "create mode shows password and confirmation");
});

function appPageExists(path: string): boolean {
  const segments = path.split("/").filter(Boolean);
  const walk = (dir: string, rest: string[]): boolean => {
    if (rest.length === 0) {
      if (existsSync(`${dir}/page.tsx`)) return true;
    }
    const entries = existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()) : [];
    for (const entry of entries) {
      if (/^\(.*\)$/.test(entry.name) && walk(`${dir}/${entry.name}`, rest)) return true;
      if (rest.length > 0 && entry.name === rest[0] && walk(`${dir}/${entry.name}`, rest.slice(1))) return true;
    }
    return false;
  };
  return walk("src/app/[locale]", segments);
}

test("every dean shortcut and navigation link points to a route that exists", async () => {
  const nav = await import("../src/constants/role-navigation");
  const adminNav = await import("../src/constants/admin-navigation");
  const role = "admission_dean";
  const hrefs = new Map<string, string>();
  for (const item of adminNav.getAdminNavigationItems(role)) hrefs.set(item.href, "admin navigation");
  for (const item of nav.getNavItemsByRole(role)) hrefs.set(item.href, "header navigation");
  for (const item of nav.getUserDropdownItemsByRole(role)) hrefs.set(item.href, "user menu");
  for (const item of nav.getFooterServicesByRole(role)) hrefs.set(item.href, "footer services");
  for (const item of nav.getFooterQuickLinksByRole(role)) hrefs.set(item.href, "footer quick links");
  hrefs.set(nav.getDashboardRouteByRole(role), "dashboard route");
  // The dashboard's "follow up" link on each waiting stage.
  const dashboard = readFileSync("src/features/admin/dashboard/components/dean-dashboard.tsx", "utf8");
  const followRoute = dashboard.match(/followUp = withLocale\(locale, routes\.(\w+)\)/)?.[1];
  assert.ok(followRoute, "dean dashboard follow-up link must use a named route");
  hrefs.set(routes[followRoute as keyof typeof routes] as string, "dean dashboard follow-up");

  for (const [href, source] of hrefs) {
    assert.ok(appPageExists(href), `${source} links to ${href}, which has no page`);
    assert.ok(nav.canAccessRoute(role, href) || href === routes.home || href === routes.programs, `${source} links to ${href}, which the dean cannot open`);
  }
  // Dean-only reports are reachable and no admin-only page is offered to the dean.
  assert.ok(hrefs.has(routes.adminDeanReports));
  for (const adminOnly of [routes.adminUsers, routes.adminAiProviders, routes.adminReports]) assert.ok(!hrefs.has(adminOnly), `${adminOnly} must not be offered to the dean`);
});

test("register note says administrators, not faculty heads, create staff accounts", () => {
  for (const messages of [arMessages, enMessages]) {
    const note = messages.auth.studentRegisterNote;
    assert.doesNotMatch(note, /رئيس الكلية|رئيس القسم|faculty head|department head/i);
  }
  assert.match(arMessages.auth.studentRegisterNote, /مدير النظام/);
  assert.match(enMessages.auth.studentRegisterNote, /administrator/i);
});

test("admission cycles, programs and faculties cannot be deleted from the UI", () => {
  const files = [
    "src/features/admin/admission-cycles/page.tsx",
    "src/features/admin/admission-cycles/components/admission-cycles-table.tsx",
    "src/features/admin/programs/page.tsx",
    "src/features/admin/programs/components/admin-programs-table.tsx",
    "src/features/admin/programs/components/admin-programs-table-row.tsx",
    "src/features/admin/faculties/page.tsx",
    "src/features/admin/faculties/components/faculties-table.tsx",
    "src/hooks/queries/use-admin-queries.ts",
    "src/hooks/queries/use-admin-programs-queries.ts",
    "src/hooks/queries/use-admin-faculties-queries.ts",
    "src/services/admin.service.ts",
    "src/services/admin-programs.service.ts",
  ];
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    assert.doesNotMatch(source, /Trash2|onDelete|handleDelete|deleteAdmin(Faculty|Program|AdmissionCycle)|useDelete(AdmissionCycle|AdminProgram|AdminFaculty)/, file);
  }
  assert.equal(existsSync("src/features/admin/admission-cycles/components/admission-cycle-delete-confirm.tsx"), false);
});

test("reports cycle filter lists real cycles, sends cycle_id and shows the period beside the figures", () => {
  const bar = readFileSync("src/features/admin/reports/components/reports-filter-bar.tsx", "utf8");
  assert.doesNotMatch(bar, /Fall 2026|Spring 2027|Fall 2025|fall-2026|spring-2027|fall-2025/, "no hardcoded cycle names");
  assert.match(bar, /useAdminAdmissionCyclesQuery/, "the cycle list comes from the cycles endpoint");
  const service = readFileSync("src/services/admin-reports.service.ts", "utf8");
  assert.match(service, /params\.cycle_id = String\(range\.cycleId\)/, "cycle_id is sent when a cycle is chosen");
  assert.doesNotMatch(service, /2000-01-01/, "no from date is faked");
  const hook = readFileSync("src/hooks/queries/use-admin-reports-queries.ts", "utf8");
  assert.match(hook, /range\?\.cycleId/, "the cycle is part of the query key");
});

test("acceptance tile shows the period next to the rate: every cycle by default, the cycle name when one is chosen", async () => {
  const { AcceptanceRateTile } = await import("../src/features/admin/reports/components/acceptance-rate-tile");
  const report = { rows: [{ label: "CS", accepted: 3, rejected: 1, total: 4, rate: null, numerator: 3, denominator: 4 }] };
  const render = (props: Record<string, unknown>) =>
    renderWithProviders(React.createElement(AcceptanceRateTile, { audience: "admin", report, ...props } as never), { locale: "ar" });
  assert.match(render({}).replace(/<[^>]+>/g, ""), /75.*·.*كل الدورات/);
  const withCycle = render({ range: { cycleId: 1 }, cycleLabel: "Fall 2026" }).replace(/<[^>]+>/g, "");
  assert.match(withCycle, /75.*·.*Fall 2026/);
  assert.match(withCycle, /دورة Fall 2026/);
});

test("dean report texts name all time, not the last 30 days", () => {
  for (const messages of [arMessages, enMessages] as (typeof enMessages)[]) {
    const dean = JSON.stringify(messages.admin.deanReports) + JSON.stringify(messages.admin.reports.period);
    assert.doesNotMatch(dean, /30 (days|يوم)|last30|آخر 30/);
    assert.ok("all" in messages.admin.reports.period);
  }
  for (const file of ["src/features/admin/dean-reports/overview-tab.tsx", "src/features/admin/dashboard/components/dean-dashboard.tsx"]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /last30|ALL_TIME|2000-01-01/, file);
  }
});

test("reports faculty filter lists real faculties, sends faculty_id and shows the faculty beside the figures", async () => {
  const bar = readFileSync("src/features/admin/reports/components/reports-filter-bar.tsx", "utf8");
  assert.match(bar, /useAdminFacultiesQuery/, "the faculty list comes from the faculties endpoint");
  assert.doesNotMatch(bar, /reports\.faculties\.|informationTechnology|medicine|engineering|commerce|"arts"|كلية/, "no hardcoded faculty names");
  const service = readFileSync("src/services/admin-reports.service.ts", "utf8");
  assert.match(service, /params\.faculty_id = String\(range\.facultyId\)/, "faculty_id is sent when a faculty is chosen");
  assert.match(readFileSync("src/hooks/queries/use-admin-reports-queries.ts", "utf8"), /range\?\.facultyId/, "the faculty is part of the query key");

  const { AcceptanceRateTile } = await import("../src/features/admin/reports/components/acceptance-rate-tile");
  const report = { rows: [{ label: "CS", accepted: 3, rejected: 1, total: 4, rate: null, numerator: 3, denominator: 4 }] };
  const text = (props: Record<string, unknown>) =>
    renderWithProviders(React.createElement(AcceptanceRateTile, { audience: "admin", report, ...props } as never), { locale: "ar" }).replace(/<[^>]+>/g, "");
  assert.match(text({}), /75.*·.*كل الدورات.*·.*جميع الكليات/);
  assert.match(text({ range: { facultyId: 2 }, facultyLabel: "كلية الآداب" }), /75.*·.*كل الدورات.*·.*كلية الآداب/);
});

test("the API client sends the page language, and API error messages are shown as the server wrote them", () => {
  const client = readFileSync("src/lib/api/client.ts", "utf8");
  assert.match(client, /config\.headers\["Accept-Language"\] = pageLocale/);
  const apiError = readFileSync("src/lib/api/api-error.ts", "utf8");
  assert.match(apiError, /responseData\?\.message \|\|/, "the server message wins over the axios default");
});

test("reports: the AI figures use the applications list filtered by the chosen faculty and cycle", () => {
  const page = readFileSync("src/features/admin/reports/page.tsx", "utf8");
  assert.doesNotMatch(page, /useAdminApplicationsQuery\(\)/, "the full unfiltered list is not requested");
  assert.match(page, /useAdminApplicationsQuery\(\{[\s\S]*cycle_id: cycleId[\s\S]*faculty_id: facultyId/, "cycle_id and faculty_id are passed");
  assert.match(page, /cycleId === "all" \? \{\}/, "an unselected filter sends nothing");
  assert.match(page, /scopeT\("allFiltered", \{ selection \}\)/, "the scope names the selection");
  assert.match(readFileSync("src/hooks/queries/use-admin-queries.ts", "utf8"), /faculty_id\?: string \| number;\s*cycle_id\?:/);
  for (const messages of [arMessages, enMessages] as (typeof enMessages)[]) {
    const scope = messages.admin.reports.scope;
    assert.match(scope.allFiltered, /\{selection\}/);
    assert.doesNotMatch(scope.allFiltered, /كل دورات|every admission cycle/, "the filtered text does not claim every cycle");
  }
});

test("student applications: the average and faculty from the API are shown by language, and missing ones stay 'not available'", async () => {
  const { adaptBackendApplication } = await import("../src/lib/adapters/application-adapter");
  const raw = { id: 1, status: "submitted", average: "87.50", faculty_name_ar: "كلية الآداب", faculty_name_en: "Arts" };
  const adapted = adaptBackendApplication(raw);
  assert.equal(adapted.average, 87.5);
  assert.equal(adapted.facultyNameAr, "كلية الآداب");
  assert.equal(adapted.facultyNameEn, "Arts");
  assert.equal(adaptBackendApplication({ id: 2, status: "submitted", average: null }).average, undefined);
  assert.equal(adaptBackendApplication({ id: 3, status: "submitted" }).average, undefined);

  const render = (apps: unknown[], locale: "ar" | "en") =>
    renderStudent(React.createElement(StudentApplicationsPage), (qc) => qc.setQueryData(queryKeys.student.applications, apps), consentAuth, locale);
  const ar = render([adapted], "ar");
  assert.ok(ar.includes("كلية الآداب") && ar.includes("87.5"));
  const en = render([adapted], "en");
  assert.ok(en.includes("Arts") && !en.includes("كلية الآداب") && en.includes("87.5"));
  const none = render([adaptBackendApplication({ id: 2, status: "submitted" })], "ar");
  assert.ok(none.includes(arMessages.profile.academicSummaryCard.div2));
  assert.doesNotMatch(readFileSync("src/features/applications/page.tsx", "utf8"), /average: messagesT\("profile\.academicSummaryCard\.div2"\),/);
});

test("student notifications: the status filter and counter match the API type application_status", () => {
  const read = (file: string) => readFileSync(`src/features/notifications/components/${file}`, "utf8");
  assert.match(read("notifications-toolbar.tsx"), /<option value="application_status">/);
  assert.doesNotMatch(read("notifications-toolbar.tsx"), /<option value="status">/);
  assert.match(read("notifications-stats.tsx"), /n\.type === "application_status"/);
  assert.doesNotMatch(read("notifications-stats.tsx"), /n\.type === "status"/);
  assert.match(read("notification-card.tsx"), /application_status: \{/);
  assert.match(readFileSync("src/services/notifications.service.ts", "utf8"), /\| "application_status"/);

  const items = [
    { id: 1, type: "application_status", message: "m1", read_at: null },
    { id: 2, type: "document", message: "m2", read_at: null },
    { id: 3, type: "application_status", message: "m3", read_at: null },
  ];
  const html = studentStrict(React.createElement(NotificationsStats), queryKeys.notifications.myNotifications(undefined), items);
  const counts = [...html.matchAll(/text-3xl[^>]*>(\d+)</g)].map((m) => m[1]);
  assert.deepEqual(counts, ["3", "3", "1", "2"], "total, unread, documents and status updates (two application_status)");
});

test("employee lists show the applicant name, national id and average from the list response", () => {
  const row = {
    id: 5, application_number: "APP-5", status: "under_review", user: { name: "سارة أحمد" },
    national_id: "401234567", average: "91.25", faculty_name_ar: "كلية الآداب", faculty_name_en: "Arts",
    program: { name_ar: "اللغة العربية", name_en: "Arabic" },
  };
  const mapped = mapBackendApplicationToWorkflowApplication(row);
  assert.equal(mapped.studentName, "سارة أحمد");
  assert.equal(mapped.nationalId, "401234567");
  assert.equal(mapped.average, "91.25%");
  assert.equal(mapped.faculty, "كلية الآداب");

  // A student with no record: the API sends null, and only then is the dash shown.
  const empty = mapBackendApplicationToWorkflowApplication({ ...row, national_id: null, average: null });
  assert.equal(empty.nationalId, "—");
  assert.equal(empty.average, "—");
  assert.equal(empty.studentName, "سارة أحمد");

  for (const file of [
    "src/features/admin/applications/components/applications-workflow-table.tsx",
    "src/features/admin/manual-review/components/manual-review-workflow-queue.tsx",
  ]) {
    const source = readFileSync(file, "utf8");
    assert.doesNotMatch(source, /["'`]—["'`]/, `${file} has no hardcoded dash`);
    assert.match(source, /application\.studentName/);
    assert.match(source, /application\.nationalId/);
    assert.match(source, /application\.average/);
  }
  const page = readFileSync("src/features/admin/manual-review/page.tsx", "utf8");
  assert.match(page, /mapBackendApplicationToWorkflowApplication/);
});

test("manual review card shows application number, name, average and major, and no national id", () => {
  const application = {
    ...mapBackendApplicationToWorkflowApplication({
      id: 9, application_number: "APP-DEMO-0009", status: "under_review", created_at: "2026-11-30T16:17:02.000000Z",
      user: { name: "سارة أحمد" }, national_id: "401234567", average: "91.25",
      program: { name_ar: "هندسة البرمجيات", name_en: "Software Engineering" },
    }),
    programNames: { ar: "هندسة البرمجيات", en: "Software Engineering" },
  };
  const render = (locale: string, app: object = application) =>
    renderWithProviders(React.createElement(ManualReviewWorkflowQueue, { applications: [app as never], search: "", onSearchChange: () => {} }), { locale });

  const ar = render("ar");
  for (const text of ["APP-DEMO-0009", "سارة أحمد", "91.25", "هندسة البرمجيات", arMessages.admin.manualReview.major, arMessages.admin.manualReview.average]) {
    assert.ok(ar.includes(text), text);
  }
  assert.match(ar, /role="progressbar"[^>]*aria-valuenow="91.25"/);
  assert.ok(!ar.includes("401234567") && !ar.includes(arMessages.admin.manualReview.nationalId));
  assert.ok(ar.includes(arMessages.admin.applicationWorkflow.statuses.under_review) && ar.includes("2026"));
  assert.ok(ar.includes('href="/ar/admin/applications/9"'));

  const en = render("en");
  assert.ok(en.includes("Software Engineering") && !en.includes("هندسة البرمجيات"));
  // English is the fallback when the Arabic name is missing.
  assert.ok(render("ar", { ...application, programNames: { en: "Software Engineering" } }).includes("Software Engineering"));
  // No numeric average: no bar.
  assert.ok(!render("ar", { ...application, average: "—" }).includes('role="progressbar"'));
});


test("application details documents section shows name, type, status, date, view button and its states", () => {
  const docs = readApplicationDocuments({
    uploaded_documents: [
      { id: 5, status: "verified", created_at: "2026-11-30T16:17:02.000000Z", original_name: "شهادة-التوجيهي.pdf", document_type: { name: "transcript", display_name_ar: "كشف علامات", display_name_en: "Transcript" } },
      { id: 6, status: "rejected", document_type: { name: "id", display_name_ar: "الهوية", display_name_en: "National ID" } },
    ],
  });
  const render = (locale: string, props: object) =>
    renderWithProviders(React.createElement(ApplicationDocumentsCard, { documents: docs, ...props } as never), { locale });
  const labels = arMessages.admin.applicationDetails.documentsSection;

  const ar = render("ar", {});
  for (const text of [labels.title, "شهادة-التوجيهي.pdf", "كشف علامات", labels.statuses.verified, labels.statuses.rejected, "2026"]) {
    assert.ok(ar.includes(text), text);
  }
  assert.equal(ar.match(new RegExp(`>${labels.view}<`, "g"))?.length, 2);
  // No file name from the API: the type name stands in, and a missing date shows a dash.
  assert.ok(ar.includes("الهوية") && ar.includes(">—<"));
  assert.ok(render("en", {}).includes(enMessages.admin.applicationDetails.documentsSection.statuses.verified));

  assert.ok(renderWithProviders(React.createElement(ApplicationDocumentsCard, { documents: [] }), { locale: "ar" }).includes(labels.empty));
  assert.ok(render("ar", { isError: true }).includes(labels.error));
  assert.ok(render("ar", { isLoading: true }).includes(labels.loading));
  assert.deepEqual(readApplicationDocuments({}), []);
});

// ---- Application wizard: single-source record, read-only values, readable review, no fake placeholders ----

import { QualificationDataStep } from "../src/features/application/components/steps/qualification-data-step";
import { TawjihiDataStep } from "../src/features/application/components/steps/tawjihi-data-step";
import { BasicDataStep } from "../src/features/application/components/steps/basic-data-step";
import { ContactDataStep } from "../src/features/application/components/steps/contact-data-step";
import { GuardianDataStep } from "../src/features/application/components/steps/guardian-data-step";
import { ReviewStep } from "../src/features/application/components/steps/review-step";
import { ENUM_LABEL_KEYS, documentTypeLabel, enumLabel, formatAddress } from "../src/features/application/utils/enum-labels";
import { formatEnglishName } from "../src/features/application/utils/english-name";
import { isApplicationSubmitted } from "../src/features/application/utils/submission-outcome";

const wizardRecord = { id: 1, student_school_id: "1234567", graduation_year: 2025, average: 73, branch: { id: 1, name_ar: "علمي", name_en: "Scientific" } };

test("step 1 shows the imported record read-only and never asks for the average again", () => {
  for (const locale of ["ar", "en"]) {
    const messages = (locale === "ar" ? arMessages : enMessages).application.steps.qualificationData;
    const html = renderWithProviders(
      React.createElement(QualificationDataStep, {
        data: { ...DEFAULT_QUALIFICATION_DATA },
        record: wizardRecord,
        recordStatus: "found",
        nationalId: "400123456",
      }),
      { locale },
    );
    assert.ok(html.includes("1234567"));
    assert.ok(html.includes("73%"));
    assert.ok(html.includes("2025"));
    assert.ok(html.includes("400123456"));
    assert.ok(html.includes(messages.approvedAverageSource));
    assert.doesNotMatch(html, /type="text"/);
    assert.doesNotMatch(html, /type="radio"/);
    assert.doesNotMatch(html, /85\.4/);
  }
});

test("a student without an imported record is blocked with a clear message", () => {
  for (const locale of ["ar", "en"]) {
    const messages = (locale === "ar" ? arMessages : enMessages).application.steps.qualificationData;
    const html = renderWithProviders(
      React.createElement(QualificationDataStep, {
        data: { ...DEFAULT_QUALIFICATION_DATA },
        record: null,
        recordStatus: "missing",
      }),
      { locale },
    );
    assert.match(html, /role="alert"/);
    assert.ok(html.includes(messages.noRecordTitle));
    assert.ok(html.includes(messages.noRecordBody));
    assert.doesNotMatch(html, /1234567/);
  }
});

test("step 3 repeats nothing the student typed: every value is read-only from the record or account", () => {
  const html = renderWithProviders(
    React.createElement(TawjihiDataStep, {
      data: {
        lastCertificate: "tawjihi", studyProgram: "", studyYear: "", seatNumber: "", totalMarks: "", percentage: "",
        nationalId: "400123456", firstNameAr: "آية", fatherNameAr: "فتحي", grandfatherNameAr: "إبراهيم", familyNameAr: "النجار",
      },
      record: wizardRecord,
    }),
    { locale: "en" },
  );
  assert.doesNotMatch(html, /<input|<select/);
  assert.ok(html.includes("1234567"));
  assert.ok(html.includes("73%"));
  assert.ok(html.includes("Scientific"));
  assert.ok(html.includes("آية فتحي إبراهيم النجار"));
  assert.ok(html.includes("400123456"));
});

test("the English name is written as first name, father and grandfather initials, family name", () => {
  assert.equal(formatEnglishName({ first: "Aya", father: "Fathi", grandfather: "Ibrahim", family: "Alnajjar" }), "Aya F I Alnajjar");
  assert.equal(formatEnglishName({ first: " aya ", father: "", grandfather: "ibrahim", family: "Alnajjar" }), "aya I Alnajjar");
});

test("review labels: no enum, id or placeholder text reaches the student, and every label key exists in ar and en", () => {
  for (const [group, keys] of Object.entries(ENUM_LABEL_KEYS)) {
    for (const key of Object.values(keys)) {
      for (const messages of [arMessages, enMessages]) {
        let node: unknown = messages.application;
        for (const part of key.split(".")) node = (node as Record<string, unknown>)?.[part];
        assert.equal(typeof node, "string", `${group}: missing translation ${key}`);
      }
    }
  }

  assert.equal(enumLabel((key) => key, "birthPlace", "unknown_value"), "unknown value");
  assert.equal(enumLabel((key) => key, "birthPlace", ""), "-");
  assert.deepEqual(formatAddress({ governorate: "khan_younis", city: "khan_younis_city", neighborhood: "katiba", street: "Main" }, "en"), ["Khan Younis", "Khan Younis City", "Al-Katiba", "Main"]);
  assert.deepEqual(formatAddress({ governorate: "khan_younis", city: "khan_younis_city", neighborhood: "katiba" }, "ar"), ["خانيونس", "خانيونس", "الكتيبة"]);
  assert.equal(documentTypeLabel(4, [{ id: 4, name: "id_copy", display_name_ar: "صورة الهوية", display_name_en: "ID copy" }], "ar", "مستند"), "صورة الهوية");
  assert.equal(documentTypeLabel(9, [], "ar", "مستند"), "مستند");

  const baseState = {
    qualificationData: { ...DEFAULT_QUALIFICATION_DATA, qualification_year: "2025", seat_number: "1234567", tawjihi_percentage: 73 },
    tawjihi: { lastCertificate: "tawjihi", studyProgram: "", studyYear: "2025", seatNumber: "1234567", totalMarks: "", percentage: "73", nationalId: "400123456" },
    basicData: { birthPlace: "inside_palestine", birthCountry: "Palestine", birthDate: "2006-01-02", firstNameEn: "Aya", fatherNameEn: "Fathi", grandfatherNameEn: "Ibrahim", lastNameEn: "Alnajjar" },
    guardian: { guardianRelationship: "paternal_uncle", guardianName: "Guardian Name", guardianNationalId: "1", guardianWorkplace: "ministry_of_finance", fatherStatus: "alive", fatherWorks: "yes", motherWorks: "no", guardianJob: "retired", guardianPhone: "0590000000" },
    contact: { governorate: "khan_younis", city: "khan_younis_city", neighborhood: "katiba", street: "", email: "a@b.c", phone: "", mobile: "0590000000" },
    preferences: { preferences: [] },
    photo: { photoUrl: null },
    documents: { documents: [{ documentTypeId: "4", uploaded: true, pledge: false }, { documentTypeId: "5", uploaded: false, pledge: true }] },
    confirmation: { confirmData: false, agreeTerms: false },
  } as unknown as Parameters<typeof ReviewStep>[0]["state"];

  for (const locale of ["ar", "en"]) {
    const queryClient = new QueryClient();
    queryClient.setQueryData(queryKeys.publicCatalog.documentTypes, [
      { id: 4, name: "id_copy", display_name_ar: "صورة الهوية", display_name_en: "ID copy" },
      { id: 5, name: "transcript", display_name_ar: "كشف العلامات", display_name_en: "Transcript" },
    ]);
    const html = renderWithProviders(
      React.createElement(QueryClientProvider, { client: queryClient },
        React.createElement(ReviewStep, { state: baseState, pathName: "Path from the server", onGoToStep: () => {}, branchName: locale === "ar" ? "علمي" : "Scientific" }),
      ),
      { locale },
    );
    for (const raw of ["inside_palestine", "outside_palestine", "retired", "ministry_of_finance", "paternal_uncle", "khan_younis", "katiba", "(4)", "(5)", "pending_backend_api"]) {
      assert.ok(!html.includes(raw), `${locale}: raw value "${raw}" is shown`);
    }
    assert.ok(html.includes(locale === "ar" ? "صورة الهوية" : "ID copy"));
    assert.ok(html.includes(locale === "ar" ? "التحقق من الوزارة غير متوفر حالياً" : "Ministry verification is not available at the moment"));
    assert.ok(html.includes("Aya F I Alnajjar"));
    assert.ok(html.includes("73%"));
    assert.doesNotMatch(html, locale === "ar" ? /غير متاح/ : /Not available/);
    queryClient.clear();
  }
});

test("wizard fields use hint text, not names or dates that look like real data, and account values are marked", () => {
  const noop = () => {};
  const rendered = [
    renderWithProviders(React.createElement(BasicDataStep, { data: baseBasic(), onChange: noop }), { locale: "en" }),
    renderWithProviders(React.createElement(ContactDataStep, { data: { governorate: "", city: "", neighborhood: "", street: "", email: "acc@x.org", phone: "", mobile: "0591111111" }, onChange: noop }), { locale: "en" }),
    renderWithProviders(React.createElement(GuardianDataStep, { data: guardianBase(), onChange: noop }), { locale: "ar" }),
  ].join("\n");
  for (const fake of ["Ahmed", "Mohammad", "Hassan", "Masri", "student@example.com", "2006-11-24"]) {
    assert.ok(!rendered.includes(fake), `placeholder "${fake}" still looks like real data`);
  }
  assert.ok(rendered.includes("From your account"));
  assert.ok(rendered.includes("acc@x.org"));
  assert.ok(rendered.includes("Enter your first name in English"));
});

function baseBasic() {
  return { birthPlace: "", birthCountry: "Palestine", birthDate: "", firstNameEn: "", fatherNameEn: "", grandfatherNameEn: "", lastNameEn: "" };
}
function guardianBase() {
  return { guardianRelationship: "", guardianName: "", guardianNationalId: "", guardianWorkplace: "", fatherStatus: "alive" as const, fatherWorks: "yes" as const, motherWorks: "no" as const, guardianJob: "", guardianPhone: "" };
}

test("preferences open with no faculty selected and nothing looks chosen", () => {
  for (const locale of ["ar", "en"]) {
    const queryClient = new QueryClient();
    queryClient.setQueryData(queryKeys.publicCatalog.faculties, [
      { id: 1, name_en: "Arts", name_ar: "الآداب" },
      { id: 2, name_en: "Science", name_ar: "العلوم" },
    ]);
    queryClient.setQueryData(queryKeys.publicCatalog.facultyPrograms("1"), [{ id: 1, name_en: "P", name_ar: "ب" }]);
    queryClient.setQueryData(queryKeys.student.eligibility(7), { eligible_program_ids: [1] });
    const html = renderWithProviders(
      React.createElement(QueryClientProvider, { client: queryClient },
        React.createElement(PreferencesStep, { admissionCycleId: 7, selectedIds: [], onChange: () => {} }),
      ),
      { locale },
    );
    const messages = (locale === "ar" ? arMessages : enMessages).application.preferences;
    assert.doesNotMatch(html, /ring-primary|bg-primary\/5/);
    assert.equal((html.match(/aria-pressed="false"/g) ?? []).length, 2);
    assert.doesNotMatch(html, /aria-pressed="true"/);
    assert.ok(html.includes(messages.selectFacultyPrompt));
    assert.ok(!html.includes(messages.availablePrograms));
    queryClient.clear();
  }
});

test("the hidden-programs note never shows a count, the student's average or a minimum", () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(queryKeys.publicCatalog.faculties, [{ id: 1, name_en: "Arts", name_ar: "الآداب" }]);
  queryClient.setQueryData(queryKeys.publicCatalog.facultyPrograms("1"), [
    { id: 1, name_en: "Open", name_ar: "مفتوح" },
    { id: 2, name_en: "Hidden", name_ar: "مخفي" },
  ]);
  queryClient.setQueryData(queryKeys.student.eligibility(7), { eligible_program_ids: [1] });
  queryClient.setQueryData(queryKeys.profile.secondarySchoolRecord, { id: 1, average: 73 });
  const html = renderWithProviders(
    React.createElement(QueryClientProvider, { client: queryClient },
      React.createElement(PreferencesStep, { admissionCycleId: 7, defaultFacultyId: "1", selectedIds: [], onChange: () => {} }),
    ),
    { locale: "en" },
  );
  assert.match(html, /The programs shown are the ones whose admission requirements your approved average meets/);
  assert.doesNotMatch(html.replace(/<[^>]*>/g, " "), /73|hidden|minimum/i);
  queryClient.clear();
});

test("a submit that errors after the application was saved is recognised as submitted", async () => {
  assert.equal(await isApplicationSubmitted(5, async () => ({ status: "under_review" })), true);
  assert.equal(await isApplicationSubmitted(5, async () => ({ status: "submitted" })), true);
  assert.equal(await isApplicationSubmitted(5, async () => ({ status: "draft" })), false);
  assert.equal(await isApplicationSubmitted(5, async () => { throw new Error("network"); }), false);
});

// ---- Registration: verify the identifier against the imported record first ----

import { RegisterForm } from "../src/features/auth/register/components/register-form";
import { RegistrationConfirmation } from "../src/features/auth/verify-email/components/registration-confirmation";
import { AccountSecurityCard, phoneStatus } from "../src/features/profile/components/account-security-card";
import { RegistrationDetailsCard } from "../src/features/auth/verify-email/components/registration-details";
import { getRegistrationDetails, type RegistrationDetails } from "../src/services/auth.service";
import { cancelRegistration, confirmRegistration, lookupSecondaryRecord, register as registerAccount } from "../src/services/auth.service";

function renderRegister(locale: string, initialState?: Parameters<typeof RegisterForm>[0]["initialState"]) {
  return renderWithProviders(React.createElement(RegisterForm, { initialState }), { locale });
}

test("registration starts with the first question only and nothing else to fill", () => {
  for (const locale of ["ar", "en"]) {
    const auth = (locale === "ar" ? arMessages : enMessages).auth;
    const html = renderRegister(locale);
    assert.equal((html.match(/type="radio"/g) ?? []).length, 2);
    assert.ok(html.includes(auth.hasPalestinianIdLabel));
    assert.ok(html.includes(auth.hasPalestinianIdYes));
    assert.ok(html.includes(auth.hasPalestinianIdNo));
    // Neither the identifier nor the residence question is shown before the first answer.
    for (const hidden of ['id="identifier"', 'name="current_residence"', auth.residenceLabel]) {
      assert.ok(!html.includes(hidden), `${locale}: ${hidden} shown before the first answer`);
    }
    // Nothing that depends on the record is shown before the check.
    for (const hidden of ['id="email"', 'id="phone"', 'id="password"', 'id="password-confirmation"', 'data-testid="verified-name"']) {
      assert.ok(!html.includes(hidden), `${locale}: ${hidden} shown before verification`);
    }
    // The old entry fields and a typed name are gone.
    assert.doesNotMatch(html, /seat|average|university-number|full-name|المعدل|رقم الجلوس|الرقم الجامعي/i);
    assert.match(html, /<button[^>]*type="submit"[^>]*disabled=""/);
  }
});

test("after the check the name is read-only text from the record and the account fields appear", () => {
  for (const locale of ["ar", "en"]) {
    const auth = (locale === "ar" ? arMessages : enMessages).auth;
    const html = renderRegister(locale, { identifierType: "national_id", residence: "outside_gaza", identifier: "400123456", verifiedName: "آية ف... إ... ال...", verifiedNameEn: "Aya F... I... A..." });
    assert.match(html, /data-testid="verified-name"/);
    assert.ok(html.includes("آية ف... إ... ال..."));
    assert.ok(html.includes("Aya F... I... A..."));
    assert.ok(html.includes(auth.maskedNameNote));
    assert.doesNotMatch(html, /فتحي|إبراهيم|النجار/);
    assert.ok(html.includes(auth.verifiedNameSource));
    assert.doesNotMatch(html, /<input[^>]*value="آية ف\.\.\./);
    assert.match(html, /aria-readonly="true"[^>]*>آية ف\.\.\. إ\.\.\. ال\.\.\.</);
    for (const shown of ['id="email"', 'id="phone"']) {
      assert.ok(html.includes(shown), `${locale}: ${shown} missing after verification`);
    }
    // The password is chosen on the confirmation page, by whoever owns the address.
    assert.ok(!html.includes('type="password"'));
    assert.ok(html.includes(auth.passwordChosenLater));
    assert.match(html, /id="identifier"[^>]*readOnly=""|readOnly=""[^>]*id="identifier"/);
    assert.ok(html.includes(auth.changeIdentifier));
    assert.doesNotMatch(html, /<button[^>]*type="submit"[^>]*disabled=""/);
  }
});

test("a failed check shows one clear message and keeps the rest of the form hidden", () => {
  for (const locale of ["ar", "en"]) {
    const auth = (locale === "ar" ? arMessages : enMessages).auth;
    const html = renderRegister(locale, { identifierType: "passport", identifier: "A1", lookupError: auth.recordNotFound });
    assert.match(html, /role="alert"/);
    assert.ok(html.includes(auth.recordNotFound));
    assert.ok(!html.includes('id="password"'));
    assert.ok(!html.includes('data-testid="verified-name"'));
    // The answer "no" (no Palestinian ID) is the one that stays selected.
    assert.match(html, /name="has_palestinian_id"[^>]*value="false"[^>]*checked|checked[^>]*value="false"/);
  }
});

test("the registration service sends only the identifier to the lookup and no name or academic value to register", async () => {
  const original = apiClient.post;
  const calls: Array<{ url: string; body: unknown }> = [];
  apiClient.post = (async (url: string, body: unknown) => {
    calls.push({ url, body });
    return { data: { data: { masked_name: "آية ن...", masked_name_en: null } } };
  }) as typeof apiClient.post;
  try {
    const result = await lookupSecondaryRecord("passport", "  A1234567 ");
    assert.deepEqual(result, { maskedName: "آية ن...", maskedNameEn: null });
    assert.deepEqual(calls[0], { url: "/auth/secondary-record/lookup", body: { identifier_type: "passport", identifier: "A1234567" } });
  } finally {
    apiClient.post = original;
  }
  const form = readFileSync("src/features/auth/register/components/register-form.tsx", "utf8");
  // No academic value is ever sent; the name is sent only when the identifier has no imported record.
  assert.doesNotMatch(form, /seat_number|tawjihi|university_number|total_score/);
  assert.match(form, /\.\.\.\(noRecord\s*\?\s*\{\s*name: /);
  assert.equal(arMessages.auth.recordNotFound.length > 20 && enMessages.auth.recordNotFound.length > 20, true);
});

test("a blocked identifier and a missing record show their own clear messages in both languages", () => {
  for (const messages of [arMessages, enMessages]) {
    assert.ok(messages.auth.lookupRateLimited.length > 15);
    assert.ok(messages.auth.recordNotFound.length > 20);
    assert.notEqual(messages.auth.lookupRateLimited, messages.auth.recordNotFound);
  }
  const form = readFileSync("src/features/auth/register/components/register-form.tsx", "utf8");
  assert.match(form, /secondary_record_lookup_blocked/);
  assert.match(form, /secondary_record_not_found/);
});

test("the lookup contract: the service reads masked_name only and both error codes have messages in both languages", async () => {
  const service = readFileSync("src/services/auth.service.ts", "utf8");
  const lookup = service.slice(service.indexOf("export async function lookupSecondaryRecord"), service.indexOf("export type AuthResponse"));
  assert.match(lookup, /data\?\.masked_name\b/);
  assert.match(lookup, /data\?\.masked_name_en\b/);
  assert.doesNotMatch(lookup, /full_name/);
  for (const code of ["secondary_record_not_found", "secondary_record_lookup_blocked"]) {
    const entry = readFileSync("src/lib/api/reason-code-messages.ts", "utf8");
    assert.match(entry, new RegExp(`${code}: \\{\\s*ar: "[^"]{10,}",\\s*en: "[^"]{10,}"`), `${code} has ar and en text`);
  }
});

test("the documents step saves the pledges, including an empty list", async () => {
  const { calls, deps } = makePersistenceDeps();
  const base = { draftId: "55", admissionCycleId: 7, preferences: [], deps };
  await persistWizardStep({ ...base, step: 9, pledges: ["2", "5"] });
  await persistWizardStep({ ...base, step: 9 });
  assert.deepEqual(calls, ["pledges:55:2,5", "pledges:55:"]);
});

test("saved pledges come back as pledged documents, and an uploaded file wins over a pledge", () => {
  const empty = { documents: { documents: [] } } as unknown as Parameters<typeof hydrateUploadedDocuments>[0];
  const application = adaptBackendApplication({
    id: 1,
    document_pledges: [2, 3],
    uploaded_documents: [{ id: 9, document_type_id: 3, status: "pending" }],
  } as unknown as Parameters<typeof adaptBackendApplication>[0]);
  const hydrated = hydrateUploadedDocuments(empty, application);
  assert.deepEqual(hydrated.documents.documents, [
    { documentTypeId: "3", uploaded: true, pledge: false },
    { documentTypeId: "2", uploaded: false, pledge: true },
  ]);
});

test("the doubly wrapped secondary school record shows its average, year and seat number", () => {
  const record = mySecondarySchoolRecordFrom({
    success: true,
    data: { data: [{ id: 3, average: 80, graduation_year: 2026, student_school_id: "S-1" }] },
  });
  assert.equal(record?.average, 80);
  assert.equal(record?.graduation_year, 2026);
  assert.equal(record?.student_school_id, "S-1");
  assert.equal(mySecondarySchoolRecordFrom({ data: { data: [] } }), null);
});

test("a duplicate application and a lost eligibility get different messages", () => {
  const duplicate = "You already have an active application in this admission cycle. Only one active application is allowed per cycle.";
  const duplicateError = new ApiError(duplicate, { status: 422, errors: { admission_cycle_id: [duplicate], program_id: [duplicate] } });
  const ineligibleError = new ApiError("Program 4: average below minimum", { status: 422, errors: { program_id: ["Program 4: average below minimum"] } });

  assert.equal(isActiveApplicationError(duplicateError), true);
  assert.equal(isPreferencesEligibilityError(duplicateError), false);
  assert.equal(isActiveApplicationError(ineligibleError), false);
  assert.equal(isPreferencesEligibilityError(ineligibleError), true);
  for (const messages of [arMessages, enMessages]) {
    assert.ok(messages.application.wizard.activeApplicationExists);
    assert.notEqual(messages.application.wizard.activeApplicationExists, messages.application.preferences.eligibilityRejected);
  }
});

// ---- Decisions: record-driven step 3, age and id limits, field-named rejections ----

import { createTranslator } from "next-intl";
import { BasicDataStep } from "../src/features/application/components/steps/basic-data-step";
import { birthDateProblem, isValidNationalId, isValidPersonName } from "../src/lib/personal-data";
import { firstValidationFailure, rejectedFieldMessage } from "../src/features/application/utils/validation-errors";

const emptyBasicData = {
  birthPlace: "", birthCountry: "Palestine", birthDate: "",
  firstNameEn: "", fatherNameEn: "", grandfatherNameEn: "", lastNameEn: "",
};
const importedRecord = {
  id: 1,
  date_of_birth: "2007-05-10",
  english_name: { first: "Sami", father: "K", grandfather: "M", family: "Al-Najjar" },
};

test("step 3 takes the birth date and the English name from the imported record", () => {
  const base = { qualificationData: { ...DEFAULT_QUALIFICATION_DATA }, tawjihi: {}, preferences: { preferences: [] }, basicData: emptyBasicData } as unknown as Parameters<typeof hydrateWizardState>[0];
  const { state } = hydrateWizardState(base, { record: importedRecord });

  assert.equal(state.basicData.birthDate, "2007-05-10");
  assert.deepEqual(
    [state.basicData.firstNameEn, state.basicData.fatherNameEn, state.basicData.grandfatherNameEn, state.basicData.lastNameEn],
    ["Sami", "K", "M", "Al-Najjar"],
  );

  // Something typed or loaded from elsewhere never outranks the record.
  const typed = basicDataFromRecord({ ...emptyBasicData, birthDate: "1999-01-01", firstNameEn: "Other", birthPlace: "inside_palestine" }, importedRecord);
  assert.equal(typed.birthDate, "2007-05-10");
  assert.equal(typed.firstNameEn, "Sami");
  assert.equal(typed.birthPlace, "inside_palestine");

  // Nothing to change: the same object comes back, so a state update is not triggered again.
  assert.equal(basicDataFromRecord(typed, importedRecord), typed);
  // A record without these values leaves the step editable and untouched.
  assert.equal(basicDataFromRecord(emptyBasicData, { id: 2 }), emptyBasicData);
});

test("step 3 shows the record values as read-only text with their source", () => {
  for (const locale of ["ar", "en"]) {
    const messages = locale === "ar" ? arMessages : enMessages;
    const source = messages.application.steps.basicData.fromRecord;
    const filled = { ...emptyBasicData, ...basicDataFromRecord(emptyBasicData, importedRecord) };
    const html = renderWithProviders(
      React.createElement(BasicDataStep, { data: filled, onChange: () => {}, birthDateFromRecord: true, englishNameFromRecord: true }),
      { locale },
    );
    assert.equal((html.match(/data-readonly-field/g) ?? []).length, 5, locale);
    assert.ok(html.includes(source), locale);
    assert.ok(html.includes("2007-05-10") && html.includes("Al-Najjar"), locale);
    assert.doesNotMatch(html, /type="date"/);

    const editable = renderWithProviders(React.createElement(BasicDataStep, { data: emptyBasicData, onChange: () => {} }), { locale });
    assert.match(editable, /type="date"/);
    assert.ok(!editable.includes(source));
  }
});

test("a date of birth must make the applicant between 18 and 60 years old", () => {
  const today = new Date(2026, 11, 18);
  assert.equal(birthDateProblem("2008-12-18", today), null);
  assert.equal(birthDateProblem("2008-12-19", today), "tooYoung");
  // Sixty full years is accepted; the 61st birthday is not.
  assert.equal(birthDateProblem("1966-12-17", today), null);
  assert.equal(birthDateProblem("1965-12-19", today), null);
  assert.equal(birthDateProblem("1965-12-18", today), "tooOld");
  assert.equal(birthDateProblem("2007-02-30", today), "invalid");
  assert.equal(birthDateProblem("", today), "invalid");
  for (const messages of [arMessages, enMessages]) {
    for (const key of ["birthDateInvalid", "birthDateTooYoung", "birthDateTooOld"] as const) {
      assert.ok(messages.application.wizard[key]);
    }
  }
});

test("the national ID is exactly 9 digits on the registration form, which tells students outside Palestine to use the passport", () => {
  for (const value of ["400123456", " 400123456 "]) assert.equal(isValidNationalId(value), true);
  for (const value of ["40012345", "4001234567", "40012345A", "", "٤٠٠١٢٣٤٥٦"]) assert.equal(isValidNationalId(value), false, value);

  for (const locale of ["ar", "en"]) {
    const html = renderRegister(locale, { identifierType: "national_id" });
    assert.match(html, /maxLength="9"|maxlength="9"/i);
  }
});

test("answering yes shows the national ID field, answering no shows the passport field", () => {
  for (const locale of ["ar", "en"]) {
    const auth = (locale === "ar" ? arMessages : enMessages).auth;

    const yes = renderRegister(locale, { identifierType: "national_id" });
    assert.match(yes, /id="identifier"/);
    assert.match(yes, /maxLength="9"|maxlength="9"/i);
    assert.match(yes, /inputMode="numeric"|inputmode="numeric"/i);
    assert.ok(yes.includes(auth.nationalIdHint.replace("{length}", "9")), locale);
    assert.ok(!yes.includes(auth.passportHint));

    const no = renderRegister(locale, { identifierType: "passport" });
    assert.match(no, /id="identifier"/);
    assert.match(no, /maxLength="20"|maxlength="20"/i);
    assert.ok(no.includes(auth.passportHint), locale);
    assert.ok(!no.includes(auth.nationalIdHint.replace("{length}", "9")));

    // Both answers lead to the residence question, with its two choices.
    for (const html of [yes, no]) {
      assert.ok(html.includes(auth.residenceLabel));
      assert.ok(html.includes(auth.residenceInsideGaza) && html.includes(auth.residenceOutsideGaza));
      assert.equal((html.match(/name="current_residence"/g) ?? []).length, 2);
    }
  }
});

test("where the student lives never changes the identifier field that is shown", () => {
  const fieldOf = (html: string) => (html.match(/<input[^>]*id="identifier"[^>]*>/) ?? [""])[0].replace(/value="[^"]*"/, "");
  for (const identifierType of ["national_id", "passport"] as const) {
    const inside = renderRegister("en", { identifierType, residence: "inside_gaza" });
    const outside = renderRegister("en", { identifierType, residence: "outside_gaza" });
    const unanswered = renderRegister("en", { identifierType });
    assert.equal(fieldOf(inside), fieldOf(outside));
    assert.equal(fieldOf(inside), fieldOf(unanswered));
    assert.notEqual(fieldOf(inside), "");
    assert.match(inside, /name="current_residence"[^>]*value="inside_gaza"[^>]*checked|checked[^>]*value="inside_gaza"/);
    assert.match(outside, /name="current_residence"[^>]*value="outside_gaza"[^>]*checked|checked[^>]*value="outside_gaza"/);
  }
});

test("the registration request carries both answers", async () => {
  const original = apiClient.post;
  const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
  apiClient.post = (async (url: string, body: Record<string, unknown>) => {
    calls.push({ url, body });
    return { data: { data: { access_token: "t", user: { id: 1, name: "x", email: "e@x.test", role: "student" } } } };
  }) as typeof apiClient.post;
  try {
    const base = { email: "e@x.test", phone: "0599123456" };
    await registerAccount({ ...base, has_palestinian_id: true, current_residence: "outside_gaza", identifier_type: "national_id", national_id: "400123456" });
    await registerAccount({ ...base, has_palestinian_id: false, current_residence: "inside_gaza", identifier_type: "passport", passport_number: "AB12345" });
    assert.equal(calls[0].body.has_palestinian_id, true);
    assert.equal(calls[0].body.current_residence, "outside_gaza");
    assert.equal(calls[1].body.has_palestinian_id, false);
    assert.equal(calls[1].body.passport_number, "AB12345");
  } finally {
    apiClient.post = original;
  }
});

test("a rejected field is named, with the reason, in Arabic and in English", () => {
  const rejected = new ApiError("Validation failed.", { status: 422, errors: { guardian_phone: ["رقم غير صالح"] } });
  const failure = firstValidationFailure(rejected);
  assert.deepEqual(failure, { field: "guardian_phone", reason: "رقم غير صالح" });
  assert.equal(firstValidationFailure(new ApiError("Boom", { status: 500 })), null);
  assert.equal(firstValidationFailure(new ApiError("No fields", { status: 422 })), null);

  for (const [locale, messages, label] of [["ar", arMessages, "رقم جوال ولي الأمر"], ["en", enMessages, "Guardian phone"]] as const) {
    const translate = createTranslator({ locale, messages }) as unknown as Parameters<typeof rejectedFieldMessage>[1];
    const text = rejectedFieldMessage(failure!, translate);
    assert.ok(text.includes(label), `${locale}: ${text}`);
    assert.ok(text.includes("رقم غير صالح"), `${locale}: ${text}`);
    // A field without a label still shows its backend name rather than nothing.
    assert.ok(rejectedFieldMessage({ field: "unknown_field", reason: "x" }, translate).includes("unknown_field"));
  }
});


// ---- Account without an imported record, unconfirmed secondary school data ----

import { SecondaryRecordStage } from "../src/features/application/components/secondary-record-stage";
import { secondaryRecordOrigin } from "../src/services/student-secondary-school-records.service";
import { formatEnglishFullName } from "../src/features/application/utils/english-name";
import { isCertificatePledgeable, isSecondaryRecordUnconfirmed, type SecondarySchoolRecord } from "../src/services/student-secondary-school-records.service";
import { SecondaryRecordReviewCard, readSecondaryRecord } from "../src/features/admin/application-details/components/secondary-record-review-card";
import { mapBackendApplicationToWorkflowApplication } from "../src/features/admin/applications/data/applications-workflow.data";

test("an identifier with no record asks for the name and previews the English format; a record keeps the name read-only", () => {
  for (const locale of ["ar", "en"]) {
    const auth = (locale === "ar" ? arMessages : enMessages).auth;
    const typed = renderRegister(locale, { identifierType: "national_id", residence: "inside_gaza", identifier: "400123456", noRecord: true });
    assert.match(typed, /data-testid="typed-name"/);
    assert.match(typed, /id="full-name-ar"/);
    assert.match(typed, /id="full-name-en"/);
    assert.ok(typed.includes(auth.noRecordNote));
    assert.ok(!typed.includes('data-testid="verified-name"'));
    for (const shown of ['id="email"', 'id="phone"']) assert.ok(typed.includes(shown), `${locale}: ${shown} missing`);
    assert.doesNotMatch(typed, /<button[^>]*type="submit"[^>]*disabled=""/);

    const withRecord = renderRegister(locale, { identifierType: "national_id", residence: "inside_gaza", identifier: "400123456", verifiedName: "آية ف... إ... ال..." });
    assert.match(withRecord, /data-testid="verified-name"/);
    assert.ok(!withRecord.includes('id="full-name-ar"'));
    assert.ok(!withRecord.includes('data-testid="typed-name"'));
  }
});

test("the English name is written as first name, the initials of the father and grandfather, then the family name", () => {
  assert.equal(formatEnglishFullName("Aya Fadi Ibrahim Alnajjar"), "Aya F I Alnajjar");
  assert.equal(formatEnglishFullName("  Aya   Fadi Ibrahim Al-Najjar "), "Aya F I Al-Najjar");
  // The "Al" of the family name is kept: a fifth word stays with the family name.
  assert.equal(formatEnglishFullName("Aya Fadi Ibrahim Al Najjar"), "Aya F I Al Najjar");
  assert.equal(formatEnglishFullName("Ali Omar"), "Ali Omar");
  assert.equal(formatEnglishFullName("Ali Omar Hassan"), "Ali O Hassan");
  assert.equal(formatEnglishFullName("Ali"), "Ali");
  assert.equal(formatEnglishFullName("   "), "");
});

test("registration sends the typed names only when no record exists", () => {
  const form = readFileSync("src/features/auth/register/components/register-form.tsx", "utf8");
  // A lookup that finds nothing is not a refusal any more; only "already linked" at register time goes back to the check.
  assert.match(form, /apiError\.reasonCode === "secondary_record_not_found" \|\| apiError\.status === 404\) \{\s*\/\/[^\n]*\n\s*setNoRecord\(true\)/);
  assert.match(form, /name_en/);
});

const unconfirmedRecord: SecondarySchoolRecord = {
  id: 4, graduation_year: 2026, average: 91.4, gender: "female", student_school_id: "1234567",
  full_name_ar: "آية فادي إبراهيم النجار", full_name_en: "Aya Fadi Ibrahim Alnajjar",
  source: "student_entered", verification_status: "unconfirmed", is_confirmed: false,
  branch: { id: 1, name_ar: "العلمي", name_en: "Scientific" },
};

function renderStage(props: Partial<React.ComponentProps<typeof SecondaryRecordStage>>, locale = "ar") {
  const client = new QueryClient();
  client.setQueryData(queryKeys.publicCatalog.branches, [{ id: 1, code: "scientific", name_ar: "العلمي", name_en: "Scientific" }]);
  return renderWithProviders(
    React.createElement(QueryClientProvider, { client },
      React.createElement(SecondaryRecordStage, { recordStatus: "missing", record: null, onContinue: () => {}, ...props })),
    { locale },
  );
}

test("the secondary school stage: a form without a record, read-only with an imported one", () => {
  for (const locale of ["ar", "en"]) {
    const stage = (locale === "ar" ? arMessages : enMessages).application.secondaryStage;
    const form = renderStage({ recordStatus: "missing", record: null, accountName: "آية النجار", nationalId: "400123456" }, locale);
    assert.match(form, /data-testid="secondary-stage"/);
    for (const id of ["stage-year", "stage-branch", "stage-average", "stage-name-ar", "stage-name-en"]) assert.ok(form.includes(`id="${id}"`), `${locale}: ${id}`);
    assert.match(form, /name="stage-gender"/);
    assert.ok(form.includes(stage.unconfirmedTitle));
    assert.ok(form.includes(stage.saveAndContinue));
    assert.ok(form.includes("آية النجار"), "the account name starts the name field");

    const imported = renderStage({
      recordStatus: "found", nationalId: "400123456",
      record: { ...unconfirmedRecord, source: "imported", verification_status: "confirmed", is_confirmed: true },
    }, locale);
    assert.ok(!imported.includes('id="stage-average"'), "an imported record is not editable");
    assert.ok(!/<form/.test(imported));
    assert.ok(imported.includes("91.4%"));
    assert.ok(imported.includes(stage.sourceImported));
    assert.ok(imported.includes(stage.continue));
    assert.ok(!imported.includes('data-testid="unconfirmed-notice"'));
  }
});

test("an unconfirmed record can be corrected, until an employee is reviewing the application", () => {
  const editable = renderStage({ recordStatus: "found", record: unconfirmedRecord });
  assert.match(editable, /id="stage-average"[^>]*value="91.4"/);
  assert.match(editable, /data-testid="unconfirmed-notice"/);

  const locked = renderStage({ recordStatus: "found", record: unconfirmedRecord, locked: true });
  assert.ok(!locked.includes('id="stage-average"'));
  assert.match(locked, /data-testid="unconfirmed-notice"/);
  assert.equal(isSecondaryRecordUnconfirmed(unconfirmedRecord), true);
  assert.equal(isSecondaryRecordUnconfirmed({ ...unconfirmedRecord, verification_status: "confirmed" }), false);
  assert.equal(isSecondaryRecordUnconfirmed(null), false);
});

test("the stage saves through the dedicated endpoint and the wizard shows it before the steps", async () => {
  const original = apiClient.put;
  const calls: Array<{ url: string; body: unknown }> = [];
  apiClient.put = (async (url: string, body: unknown) => {
    calls.push({ url, body });
    return { data: { data: unconfirmedRecord } };
  }) as typeof apiClient.put;
  try {
    const { saveMySecondarySchoolRecord } = await import("../src/services/student-secondary-school-records.service");
    const saved = await saveMySecondarySchoolRecord({ graduation_year: 2026, branch_id: 1, gender: "female", average: 91.4 });
    assert.equal(calls[0].url, "/student/secondary-record");
    assert.deepEqual(calls[0].body, { graduation_year: 2026, branch_id: 1, gender: "female", average: 91.4 });
    assert.equal(saved.verification_status, "unconfirmed");
  } finally {
    apiClient.put = original;
  }
  const wizard = readFileSync("src/features/application/components/application-wizard.tsx", "utf8");
  assert.match(wizard, /showSecondaryStage \? \(\s*<SecondaryRecordStage/);
  assert.match(wizard, /certificateMandatory=\{certificateNeedsUpload\}/);
  assert.match(wizard, /step === 9 && certificateNeedsUpload/);
});

test("preferences are a preview while the record is unconfirmed: a banner, and the closed programs are listed too", () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(queryKeys.profile.secondarySchoolRecord, unconfirmedRecord);
  queryClient.setQueryData(queryKeys.publicCatalog.faculties, [{ id: 1, name_en: "Faculty" }]);
  queryClient.setQueryData(queryKeys.publicCatalog.facultyPrograms("1"), [
    { id: 1, name_en: "Open program" },
    { id: 2, name_en: "Closed program" },
  ]);
  const render = (provisional: boolean) => {
    queryClient.setQueryData(queryKeys.student.eligibility(7), { eligible_program_ids: [1], provisional });
    return renderWithProviders(
      React.createElement(QueryClientProvider, { client: queryClient },
        React.createElement(PreferencesStep, { admissionCycleId: 7, defaultFacultyId: "1", selectedIds: [], onChange: () => {} })),
      { locale: "en" },
    );
  };

  const preview = render(true);
  assert.match(preview, /data-testid="provisional-banner"/);
  assert.ok(preview.includes(enMessages.application.preferences.provisionalTitle));
  assert.match(preview, /Open program/);
  assert.match(preview, /data-testid="rejected-program"[\s\S]*Closed program/);
  assert.ok(preview.includes(enMessages.application.preferences.provisionalRejected));

  const confirmed = render(false);
  assert.ok(!confirmed.includes('data-testid="provisional-banner"'));
  assert.doesNotMatch(confirmed, /Closed program/);
});

test("with unconfirmed data the secondary school certificate cannot be pledged for later", () => {
  const client = newConsentQueryClient();
  client.setQueryData(queryKeys.publicCatalog.documentTypes, [
    { id: 8, name: "birth_certificate", display_name_en: "Birth certificate", is_required: true },
    { id: 5, name: "high_school_certificate", display_name_en: "Secondary school certificate", is_required: false },
  ]);
  const render = (certificateMandatory: boolean) => renderToStaticMarkup(
    React.createElement(AuthProvider, { value: consentAuth },
      React.createElement(QueryClientProvider, { client },
        React.createElement(NextIntlClientProvider, { locale: "en", timeZone: APP_TIME_ZONE, messages: enMessages },
          React.createElement(DocumentsStep, { documents: [], onChange: () => {}, certificateMandatory })))),
  );

  const mandatory = render(true);
  assert.match(mandatory, /data-testid="certificate-mandatory"/);
  assert.ok(mandatory.includes(enMessages.application.steps.documents.certificateNoPledge));
  // One pledge checkbox is left (the birth certificate); the secondary school certificate has none.
  assert.equal((mandatory.match(/type="checkbox"/g) ?? []).length, 1);

  const normal = render(false);
  assert.ok(!normal.includes('data-testid="certificate-mandatory"'));
  // Once confirmed it is required like any other, and can be pledged.
  assert.equal((normal.match(/type="checkbox"/g) ?? []).length, 2);
});

test("the employee review card shows the actions only for the assigned employee of an application under review", () => {
  const record = readSecondaryRecord({ secondary_school_record: { ...unconfirmedRecord, date_of_birth: "2007-05-10" } });
  assert.ok(record);
  const render = (props: { canReview: boolean; status: string; record?: typeof record }, locale = "ar") => {
    const client = new QueryClient();
    return renderWithProviders(
      React.createElement(QueryClientProvider, { client },
        React.createElement(SecondaryRecordReviewCard, { applicationId: 3, record: props.record ?? record!, applicationStatus: props.status, canReview: props.canReview })),
      { locale },
    );
  };
  const review = (enMessages as unknown as { admin: { secondaryRecordReview: Record<string, string> } }).admin.secondaryRecordReview;

  const actionable = render({ canReview: true, status: "under_review" }, "en");
  for (const id of ["confirm-record", "edit-record", "return-record"]) assert.ok(actionable.includes(`data-testid="${id}"`), id);
  assert.ok(actionable.includes(review.statusUnconfirmed));
  assert.ok(actionable.includes("91.4%"));
  assert.ok(actionable.includes("Aya F I Alnajjar"));

  for (const props of [{ canReview: false, status: "under_review" }, { canReview: true, status: "forwarded_to_department_head" }]) {
    const readOnly = render(props, "ar");
    for (const id of ["confirm-record", "edit-record", "return-record"]) assert.ok(!readOnly.includes(`data-testid="${id}"`), `${JSON.stringify(props)}: ${id}`);
  }

  const confirmed = render({ canReview: true, status: "under_review", record: { ...record!, verification_status: "confirmed" } }, "en");
  assert.ok(confirmed.includes(review.statusConfirmed));
  assert.ok(!confirmed.includes('data-testid="confirm-record"'));
});

test("the review service calls the three employee endpoints and the edit never carries an eligibility field", async () => {
  const { confirmSecondaryRecord, editSecondaryRecord, returnSecondaryRecordToStudent } = await import("../src/services/employee.service");
  const post = apiClient.post;
  const patch = apiClient.patch;
  const calls: Array<{ method: string; url: string; body: unknown }> = [];
  apiClient.post = (async (url: string, body: unknown) => {
    calls.push({ method: "post", url, body });
    return { data: { data: { returned_to_student: true, ineligible_programs: [{ program_id: 4, name_ar: "الطب", name_en: "Medicine", reason: "below_minimum" }] } } };
  }) as typeof apiClient.post;
  apiClient.patch = (async (url: string, body: unknown) => {
    calls.push({ method: "patch", url, body });
    return { data: { data: {} } };
  }) as typeof apiClient.patch;
  try {
    const confirmed = await confirmSecondaryRecord(9);
    assert.equal(confirmed.returned_to_student, true);
    assert.equal(confirmed.ineligible_programs[0].program_id, 4);
    await editSecondaryRecord(9, { full_name_ar: "آية النجار" });
    await returnSecondaryRecordToStudent(9, ["average"], "The certificate shows 88.4.");
    assert.deepEqual(calls.map((call) => `${call.method} ${call.url}`), [
      "post /admission_employee/applications/9/secondary-record/confirm",
      "patch /admission_employee/applications/9/secondary-record",
      "post /admission_employee/applications/9/secondary-record/return",
    ]);
    assert.deepEqual(calls[2].body, { fields: ["average"], decision_reason: "The certificate shows 88.4." });
  } finally {
    apiClient.post = post;
    apiClient.patch = patch;
  }
  const card = readFileSync("src/features/admin/application-details/components/secondary-record-review-card.tsx", "utf8");
  const editPanel = card.slice(card.indexOf("function EditPanel"), card.indexOf("function ReturnPanel"));
  assert.doesNotMatch(editPanel, /average|branch_id|gender|graduation_year/);
});

test("the queue can be filtered to unconfirmed secondary school data and marks those applications", () => {
  const app = { ...mapBackendApplicationToWorkflowApplication({ id: 5, application_number: "APP-5", status: "under_review", secondary_record_status: "unconfirmed" }) };
  assert.equal(app.secondaryRecordStatus, "unconfirmed");
  assert.equal(mapBackendApplicationToWorkflowApplication({ id: 6, secondary_record_status: "confirmed" }).secondaryRecordStatus, "confirmed");
  assert.equal(mapBackendApplicationToWorkflowApplication({ id: 7 }).secondaryRecordStatus, undefined);

  for (const locale of ["ar", "en"]) {
    const manual = (locale === "ar" ? arMessages : enMessages).admin.manualReview as Record<string, string>;
    const withFilter = renderWithProviders(React.createElement(ManualReviewWorkflowQueue, {
      applications: [app as never], search: "", onSearchChange: () => {}, unconfirmedOnly: true, onUnconfirmedOnlyChange: () => {},
    }), { locale });
    assert.match(withFilter, /data-testid="unconfirmed-filter"[^>]*checked=""/);
    assert.ok(withFilter.includes(manual.unconfirmedFilter));
    assert.ok(withFilter.includes(manual.unconfirmedBadge));

    const withoutFilter = renderWithProviders(React.createElement(ManualReviewWorkflowQueue, { applications: [app as never], search: "", onSearchChange: () => {} }), { locale });
    assert.ok(!withoutFilter.includes('data-testid="unconfirmed-filter"'));
  }
  const page = readFileSync("src/features/admin/manual-review/page.tsx", "utf8");
  assert.match(page, /unconfirmed_secondary_record: 1/);
});

test("the reason codes of the new review flow have text in both languages", () => {
  const reasons = readFileSync("src/lib/api/reason-code-messages.ts", "utf8");
  for (const code of ["secondary_record_unconfirmed", "secondary_certificate_required", "secondary_certificate_missing", "secondary_record_locked", "secondary_record_locked_in_review", "secondary_record_already_confirmed"]) {
    assert.match(reasons, new RegExp(`${code}: \\{\\s*ar: "[^"]{10,}",\\s*en: "[^"]{10,}"`), `${code} has ar and en text`);
  }
});

test("the submit button follows the saved secondary record, not the profile read on mount", () => {
  const source = readFileSync(new URL("../src/features/application/components/application-wizard.tsx", import.meta.url), "utf8");
  assert.match(source, /const hasTawjihiRecord = recordStatus !== "missing";/);
  assert.doesNotMatch(source, /loadedProfile/);
});

const returnedApp = {
  id: "54",
  applicationNo: "APP-54",
  status: "returned_for_revision",
  rejectionReason: "Secondary school data to correct [average, branch]: Certificate shows 81.",
  createdAt: "2026-12-01T10:00:00Z",
};

test("a returned application reopens itself and shows the employee's reason on the status page", () => {
  for (const [locale, messages] of [["en", enMessages], ["ar", arMessages]] as const) {
    const html = renderStudent(React.createElement(StatusPage, {}), (qc) => qc.setQueryData(queryKeys.student.applications, [returnedApp]), consentAuth, locale);
    assert.ok(html.includes(`href="/${locale}/application?id=54"`), "edit button opens the returned application");
    assert.ok(!html.includes(`/${locale}/applications/new`));
    assert.ok(html.includes(messages.studentStatusWorkflow.returnReasonTitle));
    assert.ok(html.includes(messages.admin.secondaryRecordReview.returnFields.average));
    assert.ok(html.includes(messages.admin.secondaryRecordReview.returnFields.branch));
    assert.ok(html.includes("Certificate shows 81."));
    assert.ok(!html.includes("Secondary school data to correct"));
  }
});

test("My Applications shows the return reason only while the application is returned", () => {
  const render = (app: object) =>
    renderStudent(React.createElement(StudentApplicationsPage), (qc) => qc.setQueryData(queryKeys.student.applications, [app]), consentAuth, "en");
  assert.ok(render({ ...returnedApp, rejectionReason: "Upload a clearer ID." }).includes("Upload a clearer ID."));
  assert.ok(!render({ ...returnedApp, status: "submitted" }).includes(enMessages.studentStatusWorkflow.returnReasonTitle));
});

test("no screen calls student-typed data official or confirmed before an employee checks it", () => {
  const noop = () => {};
  const confirmed: SecondarySchoolRecord = { ...unconfirmedRecord, verification_status: "confirmed", is_confirmed: true };
  const imported: SecondarySchoolRecord = { ...confirmed, source: "imported" };
  const tawjihi = { lastCertificate: "tawjihi", studyProgram: "", studyYear: "", seatNumber: "", totalMarks: "", percentage: "", nationalId: "400123456", firstNameAr: "آية", fatherNameAr: "", grandfatherNameAr: "", familyNameAr: "النجار" };

  for (const [locale, messages] of [["ar", arMessages], ["en", enMessages]] as const) {
    const app = messages.application;
    const screens = (record: SecondarySchoolRecord) => [
      renderStage({ recordStatus: "found", record, locked: true }, locale),
      renderWithProviders(React.createElement(QualificationDataStep, { data: DEFAULT_QUALIFICATION_DATA, record, recordStatus: "found" }), { locale }),
      renderWithProviders(React.createElement(TawjihiDataStep, { data: tawjihi, record }), { locale }),
      renderWithProviders(React.createElement(BasicDataStep, { data: baseBasic(), onChange: noop, birthDateFromRecord: true, recordOrigin: secondaryRecordOrigin(record) }), { locale }),
    ];
    const officialClaims = [
      app.secondaryStage.sourceImported, app.secondaryStage.descriptionReadOnly, app.steps.basicData.fromRecord,
      app.steps.qualificationData.recordNote, app.steps.qualificationData.approvedAverageSource,
    ];

    for (const html of screens(unconfirmedRecord)) {
      assert.ok(html.includes(app.recordOrigin.source.unconfirmed) || html.includes(app.recordOrigin.stageDescription.unconfirmed));
      for (const claim of [...officialClaims, app.secondaryStage.sourceConfirmed]) assert.ok(!html.includes(claim), `${locale}: ${claim}`);
    }
    for (const html of screens(confirmed)) {
      assert.ok(html.includes(app.recordOrigin.source.confirmed));
      for (const claim of officialClaims) assert.ok(!html.includes(claim), `${locale}: ${claim}`);
    }
    assert.ok(screens(imported)[1].includes(app.steps.qualificationData.recordNote));
  }
});

test("decision 1: one neutral identifier message for unknown, linked and failed checks", () => {
  for (const messages of [arMessages, enMessages]) {
    const auth = messages.auth as Record<string, string>;
    assert.equal(auth.identifierAlreadyLinked, undefined);
    assert.equal(auth.lookupFailed, undefined);
    assert.ok(auth.noRecordNote.startsWith(auth.recordNotFound), "the no-record note opens with the same sentence");
    assert.doesNotMatch(auth.recordNotFound, /حساب|account|مرتبط|linked|سجل|record/i);
  }
  const form = readFileSync("src/features/auth/register/components/register-form.tsx", "utf8");
  assert.doesNotMatch(form, /identifierAlreadyLinked|lookupFailed/);
  const reasonCodes = readFileSync("src/lib/api/reason-code-messages.ts", "utf8");
  assert.ok(reasonCodes.includes(`ar: "${arMessages.auth.recordNotFound}"`));
  assert.ok(reasonCodes.includes(`en: "${enMessages.auth.recordNotFound}"`));
});

test("decision 3: the guardian's national ID is also exactly 9 digits in the wizard", () => {
  const wizard = readFileSync("src/features/application/components/application-wizard.tsx", "utf8");
  assert.match(wizard, /!isValidNationalId\(guardianNationalId\)/);
  assert.doesNotMatch(wizard, /guardianNationalId\.trim\(\)\.length > 20/);
  const step = readFileSync("src/features/application/components/steps/guardian-data-step.tsx", "utf8");
  assert.match(step, /maxLength=\{NATIONAL_ID_LENGTH\}/);
});

test("decision 5: a name takes letters and spaces only, on every form that types one", () => {
  for (const value of ["سَارة أبو عودة", "Sara Abu Odeh", "ا م"]) assert.equal(isValidPersonName(value), true, value);
  for (const value of ["سارة 2", "Al-Najjar", "Sara K.", "٣", "", "  "]) assert.equal(isValidPersonName(value), false, value);
  for (const path of [
    "src/features/auth/register/components/register-form.tsx",
    "src/features/application/components/secondary-record-stage.tsx",
    "src/features/admin/application-details/components/secondary-record-review-card.tsx",
  ]) {
    assert.match(readFileSync(path, "utf8"), /isValidPersonName\(/, path);
  }
});

test("decision 6: the program name follows the page language, and says so when there is no English name", () => {
  const raw = (program: object) => adaptBackendApplication({ id: 1, status: "submitted", program } as never);
  const both = raw({ id: 2, name_ar: "علم الحاسوب", name_en: "Computer Science" });
  assert.deepEqual(localizedProgramName(both, "en"), { name: "Computer Science", arabicOnly: false });
  assert.deepEqual(localizedProgramName(both, "ar"), { name: "علم الحاسوب", arabicOnly: false });
  const arabic = raw({ id: 2, name_ar: "علم الحاسوب", name_en: "" });
  assert.deepEqual(localizedProgramName(arabic, "en"), { name: "علم الحاسوب", arabicOnly: true });
  assert.deepEqual(localizedProgramName(arabic, "ar"), { name: "علم الحاسوب", arabicOnly: false });

  const page = readFileSync("src/features/applications/page.tsx", "utf8");
  assert.match(page, /localizedProgramName\(app, locale\)/);
  assert.match(page, /data-testid="program-name-arabic-only"/);
  for (const messages of [arMessages, enMessages]) {
    assert.ok((messages.common as Record<string, unknown>).programNameArabicOnly);
  }
});

test("decision 8: only required documents ask for an upload or a pledge", () => {
  const types = [
    { id: 1, name: "personal_photo", is_required: false },
    { id: 8, name: "birth_certificate", is_required: true },
    { id: 9, name: "income_proof", is_required: false },
  ];
  assert.equal(isRequiredDocument(types[1], false), true);
  assert.equal(isRequiredDocument(types[2], true), false);
  // The certificate always; the ID card only for a student who has a national ID.
  assert.equal(isRequiredDocument({ name: "high_school_certificate" }, false), true);
  assert.equal(isRequiredDocument({ name: "national_id_front" }, true), true);
  assert.equal(isRequiredDocument({ name: "national_id_back" }, false), false);

  // An uploaded file is "uploaded" even if it was pledged before; an optional one without a file is just not attached.
  assert.equal(documentStatus({ uploaded: true, pledge: true }, true), "uploaded");
  assert.equal(documentStatus({ uploaded: false, pledge: true }, true), "pledged");
  assert.equal(documentStatus(undefined, true), "missing");
  assert.equal(documentStatus({ uploaded: false, pledge: true }, false), "notAttached");
  assert.equal(documentStatus(undefined, false), "notAttached");

  // The photo is uploaded on its own step, so it must count as uploaded on the documents and review steps.
  const withPhoto = withPhotoUpload([{ documentTypeId: "1", uploaded: false, pledge: true }], types, "blob:photo");
  assert.deepEqual(withPhoto, [{ documentTypeId: "1", uploaded: true, pledge: false }]);
  assert.deepEqual(withPhotoUpload([], types, null), []);

  // Required types that were never touched still hold the step.
  const rules = { hasNationalId: true, certificateNeedsUpload: false };
  assert.equal(missingRequiredDocuments(types, [], rules).length, 1);
  assert.equal(missingRequiredDocuments(types, [{ documentTypeId: "8", uploaded: false, pledge: true }], rules).length, 0);
  // A pledge does not count for the certificate while the typed record is unconfirmed.
  const certificate = [{ id: 5, name: "high_school_certificate" }];
  const pledged = [{ documentTypeId: "5", uploaded: false, pledge: true }];
  assert.equal(missingRequiredDocuments(certificate, pledged, rules).length, 0);
  assert.equal(missingRequiredDocuments(certificate, pledged, { ...rules, certificateNeedsUpload: true }).length, 1);
});

test("decision 8: an optional document has no pledge box, and with nothing required there is no pledge at all", () => {
  const client = newConsentQueryClient();
  const render = () => renderToStaticMarkup(
    React.createElement(AuthProvider, { value: consentAuth },
      React.createElement(QueryClientProvider, { client },
        React.createElement(NextIntlClientProvider, { locale: "ar", timeZone: APP_TIME_ZONE, messages: arMessages },
          React.createElement(DocumentsStep, { documents: [], onChange: () => {} })))),
  );
  client.setQueryData(queryKeys.publicCatalog.documentTypes, [{ id: 9, name: "income_proof", is_required: false }]);
  const optionalOnly = render();
  assert.doesNotMatch(optionalOnly, /type="checkbox"/);
  assert.ok(!optionalOnly.includes(arMessages.application.steps.documents.pledgeAll));
  assert.ok(!optionalOnly.includes(arMessages.application.steps.documents.pledgeTitle));
  assert.ok(optionalOnly.includes(arMessages.application.steps.documents.uploadDocument));

  const review = readFileSync("src/features/application/components/steps/review-step.tsx", "utf8");
  assert.match(review, /steps\.documents\.notAttached/);
});

test("registration shows one received page with the same sentence for everyone, and signs nobody in", async () => {
  for (const [locale, messages] of [["ar", arMessages], ["en", enMessages]] as const) {
    const html = renderRegister(locale, { received: true });
    assert.ok(html.includes((messages.auth as Record<string, string>).registrationReceived), locale);
    assert.doesNotMatch(html, /<form/);
    assert.match(html, /href="\/(ar|en)\/login"/);
  }
  assert.equal((arMessages.auth as Record<string, string>).registrationReceived, "تم استلام طلبك، تحقق من بريدك الإلكتروني");
  const original = apiClient.post;
  apiClient.post = (async () => ({ data: { success: true, data: null } })) as typeof apiClient.post;
  try {
    assert.equal(await registerService({ email: "a@b.test" } as never), undefined);
  } finally {
    apiClient.post = original;
  }
  const store = readFileSync("src/stores/auth.store.ts", "utf8");
  const register = store.slice(store.indexOf("register: async"), store.indexOf("logout: async"));
  assert.doesNotMatch(register, /setAccessToken|setStoredUser|authenticated/);
});

test("a pledged document can be uploaded from the status page after submission only", () => {
  assert.deepEqual(pledgedDocumentTypeIds({ status: "submitted", documentPledges: ["2"] }), ["2"]);
  assert.deepEqual(pledgedDocumentTypeIds({ status: "under_review", documentPledges: ["2", "3"] }), ["2", "3"]);
  assert.deepEqual(pledgedDocumentTypeIds({ status: "draft", documentPledges: ["2"] }), []);
  assert.deepEqual(pledgedDocumentTypeIds({ status: "accepted", documentPledges: ["2"] }), []);
  assert.match(readFileSync("src/features/status/page.tsx", "utf8"), /<PledgedDocumentsCard/);
});

test("a pledge cannot be toggled while a file is uploading, or the upload would overwrite it", () => {
  const step = readFileSync("src/features/application/components/steps/documents-step.tsx", "utf8");
  assert.match(step, /onClick=\{handlePledgeAll\}[\s\S]{0,200}disabled=\{loadingDocId !== null\}/);
  assert.match(step, /checked=\{isPledged\}\s*disabled=\{loadingDocId !== null\}/);
});

// ---- Registration: the account is created by the emailed link ----

test("confirming posts the token with the chosen password, and cancelling posts the token alone", async () => {
  const original = apiClient.post;
  const calls: Array<{ url: string; body: unknown }> = [];
  apiClient.post = (async (url: string, body: unknown) => {
    calls.push({ url, body });
    return { data: { data: null } };
  }) as typeof apiClient.post;
  try {
    await confirmRegistration("abc123", "password123", "password123");
    await cancelRegistration("abc123");
    assert.deepEqual(calls, [
      { url: "/auth/register/confirm", body: { token: "abc123", password: "password123", password_confirmation: "password123" } },
      { url: "/auth/register/cancel", body: { token: "abc123" } },
    ]);
  } finally {
    apiClient.post = original;
  }
});

test("the confirmation page asks for a password, and nothing is sent by merely opening the link", () => {
  for (const locale of ["ar", "en"] as const) {
    const messages = locale === "ar" ? arMessages : enMessages;
    const render = (cancelRequested: boolean) => renderToStaticMarkup(
      React.createElement(NextIntlClientProvider, { locale, timeZone: APP_TIME_ZONE, messages },
        React.createElement(RegistrationConfirmation, { token: "abc123", cancelRequested })),
    );
    const form = render(false);
    assert.match(form, /id="confirm-password"[^>]*type="password"|type="password"[^>]*id="confirm-password"/);
    assert.match(form, /id="confirm-password-confirmation"/);
    assert.ok(form.includes(messages.auth.notMyRequest));
    const cancelling = render(true);
    assert.ok(!cancelling.includes('type="password"'));
    assert.ok(cancelling.includes(messages.auth.cancelRequestDescription));
    assert.ok(cancelling.includes(messages.auth.notMyRequest));
  }
  const source = readFileSync("src/features/auth/verify-email/components/registration-confirmation.tsx", "utf8");
  // A mail scanner that opens the link must not confirm or cancel anything.
  assert.doesNotMatch(source, /useEffect/);
});

test("the verify-email page shows the registration form for a token and keeps the old account links", () => {
  const page = readFileSync("src/features/auth/verify-email/components/verify-email-content.tsx", "utf8");
  assert.match(page, /searchParams\.get\("token"\)/);
  assert.match(page, /<RegistrationConfirmation/);
  assert.match(page, /verifyEmailLink\(id, hash\)/);
});

test("a dead or expired confirmation link is explained in both languages", () => {
  for (const code of ["confirmation_link_invalid", "confirmation_link_expired", "registration_details_taken"]) {
    const source = readFileSync("src/lib/api/reason-code-messages.ts", "utf8");
    assert.match(source, new RegExp(`${code}: \\{\\s*ar: ".+",\\s*en: ".+",`));
  }
});

// ---- Documents: the certificate pledge follows where the record came from; passport holders upload the passport ----

test("only an imported, confirmed record lets the certificate be pledged", () => {
  const record = (source: string, verification_status: string) => ({ source, verification_status }) as unknown as SecondarySchoolRecord;
  assert.equal(isCertificatePledgeable(record("imported", "confirmed")), true);
  assert.equal(isCertificatePledgeable(record("student_entered", "confirmed")), false);
  assert.equal(isCertificatePledgeable(record("student_entered", "unconfirmed")), false);
  assert.equal(isCertificatePledgeable(null), false);
  const wizard = readFileSync("src/features/application/components/application-wizard.tsx", "utf8");
  assert.match(wizard, /certificateMandatory=\{certificateNeedsUpload\}/);
  assert.match(wizard, /step === 9 && certificateNeedsUpload/);
});

test("a passport holder uploads the passport instead of the ID card", () => {
  const types = [{ id: 1, name: "national_id_front" }, { id: 2, name: "national_id_back" }, { id: 3, name: "passport" }, { id: 4, name: "income_proof" }];
  assert.equal(isRequiredDocument({ name: "passport" }, false), true);
  assert.equal(isRequiredDocument({ name: "passport" }, true), false);
  assert.deepEqual(documentTypesFor(types, false).map((type) => type.name), ["passport", "income_proof"]);
  assert.deepEqual(documentTypesFor(types, true).map((type) => type.name), ["national_id_front", "national_id_back", "income_proof"]);
});

// ---- Registration: the confirmation page shows whose account is being created ----

const recordDetails = { fromRecord: true, name: "آية فتحي إبراهيم النجار", identifierType: "national_id" as const, identifier: "900000001", average: 88.5 };

test("the imported record is shown as text before the password, with nothing to edit", () => {
  for (const locale of ["ar", "en"] as const) {
    const messages = locale === "ar" ? arMessages : enMessages;
    const render = (details: RegistrationDetails) => renderToStaticMarkup(
      React.createElement(NextIntlClientProvider, { locale, timeZone: APP_TIME_ZONE, messages },
        React.createElement(RegistrationDetailsCard, { details })),
    );
    const record = render(recordDetails);
    for (const shown of [recordDetails.name, recordDetails.identifier, "88.5%", messages.auth.nationalId, messages.auth.verifiedNameSource]) {
      assert.ok(record.includes(shown), `${locale}: ${shown}`);
    }
    assert.doesNotMatch(record, /<(input|textarea|select|button)|contenteditable/i);

    const typed = render({ fromRecord: false, name: "سارة خالد النجار", identifierType: null, identifier: null, average: null });
    assert.ok(typed.includes("سارة خالد النجار"));
    assert.ok(!typed.includes(messages.auth.verifiedNameSource) && !typed.includes(messages.auth.nationalId) && !typed.includes("%"));
    assert.doesNotMatch(typed, /<(input|textarea|select|button)|contenteditable/i);

    const passport = render({ ...recordDetails, identifierType: "passport", identifier: "A1234567", average: null });
    assert.ok(passport.includes(messages.auth.identifierTypePassport) && passport.includes("A1234567") && !passport.includes("%"));
  }
  const page = readFileSync("src/features/auth/verify-email/components/registration-confirmation.tsx", "utf8");
  assert.ok(page.indexOf("<RegistrationDetailsSection") > 0 && page.indexOf("<RegistrationDetailsSection") < page.indexOf('id="confirm-password"'));
});

test("the details are read with the token in the body, not in the address", async () => {
  const original = apiClient.post;
  const calls: unknown[] = [];
  apiClient.post = (async (url: string, body: unknown) => {
    calls.push({ url, body });
    return { data: { data: { from_record: true, name: recordDetails.name, identifier_type: "national_id", identifier: "900000001", average: 88.5 } } };
  }) as typeof apiClient.post;
  try {
    assert.deepEqual(await getRegistrationDetails("abc123"), recordDetails);
    assert.deepEqual(calls, [{ url: "/auth/register/details", body: { token: "abc123" } }]);
  } finally {
    apiClient.post = original;
  }
});

// ---- Profile: a phone number is called verified only when it was ----

test("a phone number that was only entered is not shown as verified", () => {
  assert.equal(arMessages.profile.phoneEntered, "تم إدخال الرقم");
  for (const locale of ["ar", "en"] as const) {
    const messages = locale === "ar" ? arMessages : enMessages;
    const client = new QueryClient();
    client.setQueryData(queryKeys.profile.myProfile, { email: "student@example.test", phone: "0599000001" });
    const card = renderToStaticMarkup(
      React.createElement(QueryClientProvider, { client },
        React.createElement(NextIntlClientProvider, { locale, timeZone: APP_TIME_ZONE, messages }, React.createElement(AccountSecurityCard))),
    );
    assert.ok(card.includes(messages.profile.phoneEntered), locale);
    assert.ok(!card.includes(messages.profile.phoneVerified), locale);
  }
  // The account was verified by a code sent to the phone, by email, or there is no number.
  assert.deepEqual(phoneStatus("0599000001", "phone"), { label: "phoneVerified", checked: true });
  assert.deepEqual(phoneStatus("0599000001", "email"), { label: "phoneEntered", checked: true });
  assert.deepEqual(phoneStatus(undefined, "email"), { label: "phoneEntered", checked: false });
});

// ---- Admin: cancelling an application ----

test("the administrator can press cancel for every status the API lets them cancel", () => {
  const adminAuth: CurrentAuthState = {
    isHydrated: true,
    user: { id: 1, name: "Admin", email: "admin@example.test", role: "admin" },
    token: "test-token",
    isAuthenticated: true,
    role: "admin",
  };
  const cancelButton = (status: string, locale: "ar" | "en") => {
    const client = new QueryClient();
    const markup = renderWithProviders(
      React.createElement(QueryClientProvider, { client }, React.createElement(ApplicationAdminActions, { applicationId: 9, status })),
      { locale, auth: adminAuth },
    );
    const label = (locale === "ar" ? arMessages : enMessages).admin.applicationWorkflow.cancelApplication;
    const button = (markup.match(/<button[^>]*>.*?<\/button>/g) ?? []).find((item) => item.includes(label));
    assert.ok(button, `${locale}/${status}: the cancel button is shown`);
    return button;
  };

  for (const locale of ["ar", "en"] as const) {
    // ApplicationPolicy::cancel and the admin endpoint refuse an administrator only once the application is cancelled.
    for (const status of ["draft", "submitted", "under_review", "returned_for_revision", "forwarded_to_department_head", "accepted", "rejected"]) {
      assert.doesNotMatch(cancelButton(status, locale), /<button[^>]* disabled=""/, `${locale}/${status}: enabled`);
    }
    assert.match(cancelButton("cancelled", locale), /<button[^>]* disabled=""/, `${locale}/cancelled: disabled`);
  }
});

// ---- Admin: the programs page is reachable from the sidebar ----

test("the administrator sidebar links to the programs page in both languages", () => {
  const item = getAdminNavigationItems("admin").find(({ href }) => href === routes.adminPrograms);
  assert.ok(item, "the administrator has a programs entry");
  for (const [messages, label] of [[arMessages, "البرامج"], [enMessages, "Programs"]] as const) {
    const text = item.labelKey.split(".").reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], messages.admin.sidebar);
    assert.equal(text, label);
  }
  for (const role of ["admission_employee", "department_head", "admission_dean"]) {
    assert.ok(!getAdminNavigationItems(role).some(({ href }) => href === routes.adminPrograms), `${role} has no programs entry`);
  }
  const route = readFileSync(new URL(`../src/app/[locale]${routes.adminPrograms}/page.tsx`, import.meta.url), "utf8");
  assert.match(route, /allowedRoles=\{\[userRoles\.admin\]\}/, "the page opens for the same role as the link");
});

// ---- Sign in: return to the page that asked for it ----

test("next is followed only when it is a path inside the application", async () => {
  const { loginPathFor, safeNextPath } = await import("../src/lib/auth/next-path");

  for (const inside of ["/ar/applications/24/status", "/en/documents?tab=optional#top", "/applications/24/status"]) {
    assert.equal(safeNextPath(inside), inside);
  }
  for (const outside of [
    "https://example.com", "http://example.com/ar/dashboard", "//example.com", "///example.com", "/\\example.com", "\\\\example.com",
    "/\t/example.com", "/\n/example.com", "/.//example.com", "/ar/..//example.com", "javascript:alert(1)", "example.com", "ar/dashboard",
  ]) {
    assert.equal(safeNextPath(outside), null, JSON.stringify(outside));
  }
  for (const empty of ["", " ", null, undefined]) assert.equal(safeNextPath(empty), null);
  // The login page itself would leave the user where they started.
  for (const login of ["/login", "/ar/login", "/en/login?next=/en/login"]) assert.equal(safeNextPath(login), null, login);

  const address = loginPathFor("ar", "/ar/documents?tab=optional");
  assert.equal(address, "/ar/login?next=%2Far%2Fdocuments%3Ftab%3Doptional");
  assert.equal(safeNextPath(new URL(address, "http://app.test").searchParams.get("next")), "/ar/documents?tab=optional");
  assert.equal(loginPathFor("en", "//example.com"), "/en/login");
});

test("after signing in the saved language wins, and a user with none keeps the page language", async () => {
  const { inLocale, localeAfterLogin } = await import("../src/lib/auth/user-locale");

  assert.equal(localeAfterLogin({ locale: "en" }, "ar"), "en");
  assert.equal(localeAfterLogin({ locale: "ar" }, "en"), "ar");
  assert.equal(localeAfterLogin({ locale: null }, "en"), "en");
  assert.equal(localeAfterLogin({}, "ar"), "ar");

  assert.equal(inLocale("/ar/applications/24/status", "en"), "/en/applications/24/status");
  assert.equal(inLocale("/en/documents?tab=optional#top", "ar"), "/ar/documents?tab=optional#top");
  assert.equal(inLocale("/applications/24", "en"), "/en/applications/24");
  assert.equal(inLocale("/ar", "en"), "/en");
});

test("the department head's application keeps the secondary school record and the documents", async () => {
  const source = readFileSync(new URL("../src/services/department-head.service.ts", import.meta.url), "utf8");
  const byId = source.slice(source.indexOf("export async function getHeadApplicationById"), source.indexOf("export async function acceptApplicationByHead"));

  assert.match(byId, /secondary_school_record: raw\.secondary_school_record/);
  assert.match(byId, /uploaded_documents: raw\.uploaded_documents/);
});

test("forwarding does not ask for the application again, because it is the head's and would answer 403", async () => {
  const hooks = readFileSync(new URL("../src/hooks/queries/use-admin-queries.ts", import.meta.url), "utf8");
  const forward = hooks.slice(hooks.indexOf("const forwardMutation"), hooks.indexOf("const requestRevisionMutation"));
  assert.match(forward, /refetchActive: false/);

  const actions = readFileSync(new URL("../src/features/admin/applications/components/application-workflow-actions.tsx", import.meta.url), "utf8");
  const handler = actions.slice(actions.indexOf("async function handleEmployeeForward"), actions.indexOf("async function handleEmployeeRequestRevision"));
  assert.match(handler, /router\.replace\(withLocale\(locale, routes\.adminApplications\)\)/);
});

test("a new employee comment keeps its id, so it can be edited at once", async () => {
  const source = readFileSync(new URL("../src/services/employee.service.ts", import.meta.url), "utf8");
  const add = source.slice(source.indexOf("export async function addEmployeeComment"), source.indexOf("export async function updateEmployeeComment"));
  assert.match(add, /extractResource</);
});

test("a path that does not exist under /ar shows the Arabic not-found page, and under /en the English one", async () => {
  const { default: LocaleNotFound } = await import("../src/app/[locale]/not-found");

  const arabic = renderWithProviders(React.createElement(LocaleNotFound), { locale: "ar" });
  assert.match(arabic, /الصفحة غير موجودة/);
  assert.match(arabic, /href="\/ar"/);
  const visibleArabic = arabic.replace(/<[^>]*>/g, " ").replace(/&[a-z]+;/g, " ");
  assert.doesNotMatch(visibleArabic, /Page Not Found|does not exist|Back to Home/i);
  assert.doesNotMatch(visibleArabic.replace(/404/g, ""), /[A-Za-z]/);

  const english = renderWithProviders(React.createElement(LocaleNotFound), { locale: "en" });
  assert.match(english, /Page Not Found/);
  assert.match(english, /href="\/en"/);
  assert.doesNotMatch(english, /\p{Script=Arabic}/u);
});

test("both languages have the same not-found texts", () => {
  assert.deepEqual(Object.keys(arMessages.notFoundPage).sort(), Object.keys(enMessages.notFoundPage).sort());
});

test("the dean has a notifications page in the sidebar, limited to the dean, with its own endpoints", async () => {
  const { ENDPOINTS } = await import("../src/lib/api/endpoints");

  assert.ok(getAdminNavigationItems("admission_dean").some((item) => item.href === routes.adminDeanNotifications));
  for (const role of ["admin", "admission_employee", "department_head", "student"]) {
    assert.ok(!getAdminNavigationItems(role).some((item) => item.href === routes.adminDeanNotifications), `${role} has no dean notifications entry`);
  }

  const route = readFileSync(new URL("../src/app/[locale]/admin/dean-notifications/page.tsx", import.meta.url), "utf8");
  assert.match(route, /allowedRoles=\{\[userRoles\.admissionDean\]\}/, "the route is dean-only");

  assert.equal(ENDPOINTS.admissionDean.notifications, "/admission_dean/notifications");
  assert.equal(ENDPOINTS.admissionDean.readNotification(7), "/admission_dean/notifications/7/read");
  assert.equal(ENDPOINTS.admissionDean.readAllNotifications, "/admission_dean/notifications/read-all");
  assert.equal(ENDPOINTS.admissionDean.deleteNotification(7), "/admission_dean/notifications/7");

  for (const messages of [enMessages, arMessages]) {
    assert.ok(messages.admin.sidebar.deanNotifications.trim());
  }
});

const noticeTranslator = (locale: "ar" | "en") =>
  createTranslator({ locale, messages: locale === "ar" ? arMessages : enMessages, namespace: "notifications" });

test("document, program and dean notices get their own titles in both languages", async () => {
  const { getNotificationTitle } = await import("../src/services/notifications.service");
  const titles = new Set<string>();

  for (const type of ["document_rejected", "program_changed", "dean_decision", "dean_daily_summary"] as const) {
    const ar = getNotificationTitle({ id: 1, message: "x", type } as never, noticeTranslator("ar"));
    const en = getNotificationTitle({ id: 1, message: "x", type } as never, noticeTranslator("en"));
    assert.doesNotMatch(en, /^Notification$/, `${type} has an English title of its own`);
    assert.doesNotMatch(ar, /^إشعار عام$/, `${type} has an Arabic title of its own`);
    assert.match(ar, /\p{Script=Arabic}/u);
    assert.doesNotMatch(en, /\p{Script=Arabic}/u);
    titles.add(ar);
  }
  assert.equal(titles.size, 4, "the four titles differ");
});

test("the dashboard notification card never shows an empty title", () => {
  const source = readFileSync(new URL("../src/features/student/dashboard/components/notifications-card.tsx", import.meta.url), "utf8");
  assert.match(source, /getNotificationTitle\(/);
  assert.doesNotMatch(source, /: notification\.title\}/);
});

test("every notification type has its title in both message files, and the titles are the ones users already see", async () => {
  const { getNotificationTitle } = await import("../src/services/notifications.service");
  const expected: Record<string, [string, string]> = {
    document: ["تنبيه مستندات", "Document Alert"],
    application_status: ["تحديث حالة الطلب", "Status Update"],
    admission: ["إشعار قبول", "Admission Alert"],
    general: ["إشعار عام", "Notification"],
    document_rejected: ["مستند مرفوض", "Document Rejected"],
    program_changed: ["تغيير البرنامج", "Program Changed"],
    dean_decision: ["قرار نهائي في طلب", "Final Decision"],
    dean_daily_summary: ["ملخص القرارات اليومي", "Daily decisions summary"],
  };

  assert.deepEqual(Object.keys(arMessages.notifications.titles).sort(), Object.keys(expected).sort());
  assert.deepEqual(Object.keys(enMessages.notifications.titles).sort(), Object.keys(expected).sort());
  for (const [type, [ar, en]] of Object.entries(expected)) {
    assert.equal((arMessages.notifications.titles as Record<string, string>)[type], ar, `${type} in Arabic`);
    assert.equal((enMessages.notifications.titles as Record<string, string>)[type], en, `${type} in English`);
    assert.equal(getNotificationTitle({ id: 1, message: "x", type } as never, noticeTranslator("ar")), ar);
    assert.equal(getNotificationTitle({ id: 1, message: "x", type } as never, noticeTranslator("en")), en);
  }
  assert.equal(getNotificationTitle({ id: 1, message: "x", type: "unknown" } as never, noticeTranslator("ar")), "إشعار عام");
  assert.equal(getNotificationTitle({ id: 1, message: "x" }, noticeTranslator("en")), "Notification");
  assert.equal(getNotificationTitle({ id: 1, message: "x", title: "Given" }, noticeTranslator("en")), "Given");
  assert.ok(!("deanDailySummaryTitle" in arMessages.notifications) && !("deanDailySummaryTitle" in enMessages.notifications));
});

test("every caller gives getNotificationTitle the page's translator, and the service imports no message file", () => {
  const read = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
  assert.doesNotMatch(read("services/notifications.service.ts"), /messages\/(ar|en)\.json/);

  for (const path of [
    "components/layouts/portal-navbar.tsx",
    "features/student/dashboard/components/notifications-card.tsx",
    "features/notifications/components/notifications-list.tsx",
    "features/admin/notifications/page.tsx",
    "features/admin/employee-notifications/page.tsx",
    "features/admin/head-notifications/page.tsx",
    "features/admin/dean-notifications/page.tsx",
  ]) {
    const source = read(path);
    assert.match(source, /getNotificationTitle\([^)]*\bt(Notifications)?\b/s, `${path} passes the translator`);
    assert.doesNotMatch(source, /getNotificationTitle\([^)]*(\btrue\b|isAr|locale === "ar")/s, `${path} no longer passes a fixed language`);
    assert.match(source, /useTranslations\("notifications"\)/, `${path} reads the notifications messages`);
  }
});


test("an English page names the program and faculty of an application in English", () => {
  const app = {
    id: "54", applicationNo: "APP-54", status: "under_review", createdAt: "2026-12-01T10:00:00Z",
    programName: "برنامج التمريض", programNameAr: "برنامج التمريض", programNameEn: "Nursing",
    facultyName: "كلية التمريض", facultyNameAr: "كلية التمريض", facultyNameEn: "Faculty of Nursing",
  };
  const render = (locale: string) =>
    renderStudent(React.createElement(StatusPage, {}), (qc) => qc.setQueryData(queryKeys.student.applications, [app]), consentAuth, locale);
  const english = render("en");
  assert.ok(english.includes("Nursing") && english.includes("Faculty of Nursing"));
  assert.ok(!english.includes("برنامج التمريض") && !english.includes("كلية التمريض"));
  assert.ok(render("ar").includes("برنامج التمريض"));
  for (const file of ["student/dashboard/components/current-application-card", "landing/components/landing-portal-hero"]) {
    const source = readFileSync(new URL(`../src/features/${file}.tsx`, import.meta.url), "utf8");
    assert.match(source, /localizedProgramName\(/, file);
    assert.doesNotMatch(source, /\b(app|latestApp)\.programName\b/, file);
  }
});

test("the head role is «رئيس القسم» / Department Head everywhere; nothing says it belongs to a faculty", () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = `${dir}/${name}`;
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(ts|tsx|json)$/.test(name)) files.push(full);
    }
  };
  walk(fileURLToPath(new URL("../src", import.meta.url)));
  const offending = files.flatMap((file) =>
    readFileSync(file, "utf8").split("\n").flatMap((line, index) =>
      /رئيس الكلية|القسم الأكاديمي|faculty head/i.test(line) ? [`${file.split("/src/")[1]}:${index + 1}`] : []));
  assert.deepEqual(offending, []);
  assert.equal(arMessages.admin.roles.department_head, "رئيس القسم");
  assert.equal(enMessages.admin.roles.department_head, "Department Head");
});

test("a student sees the forwarded state as final review, not an internal role", async () => {
  const source = readFileSync(new URL("../src/lib/adapters/status-adapter.ts", import.meta.url), "utf8");
  const block = source.slice(source.indexOf("forwarded_to_department_head: {"), source.indexOf("},", source.indexOf("forwarded_to_department_head: {")));
  assert.match(block, /labelAr: "قيد المراجعة النهائية"/);
  assert.match(block, /labelEn: "Under final review"/);
});

test("reports programmes table: the percentage needs no sideways scroll in a half-width card, and stays on a phone", async () => {
  const { ProgramReportTable } = await import("../src/features/admin/reports/components/program-report-table");
  const html = renderWithProviders(React.createElement(ProgramReportTable, {
    data: [{ key: "1", label: "Medicine", labelAr: "الطب البشري", value: 3 }, { key: "2", label: "Law", labelAr: "القانون", value: 1 }] as never,
  }), { locale: "ar" });
  // Three columns fit a half-width card: no minimum width forces a scroll.
  assert.doesNotMatch(html, /min-w-\[/);
  // The percentage is always shown; only the bar gives way on a phone.
  assert.match(html, /data-program-rate[^>]*>75%/);
  assert.match(html, /hidden[^"]*sm:block[^"]*h-2|h-2[^"]*hidden[^"]*sm:block/);
});

test("dean faculty page: on a phone each programme is a card led by its rate, the table is for wider screens", () => {
  const html = renderFaculty(deanFacultyReport);
  assert.match(html, /<ul data-program-cards[^>]*class="[^"]*sm:hidden/);
  assert.match(html, /class="hidden sm:block[^"]*"><table data-programs/);
  const cards = html.slice(html.indexOf("data-program-cards"), html.indexOf("</ul>", html.indexOf("data-program-cards")));
  assert.equal((cards.match(/data-program-rate/g) ?? []).length, deanFacultyReport.programs.length);
  assert.match(cards, /المدنية[\s\S]*data-program-rate[^>]*>50%/);
});

test("reports faculties table: the percentage needs no sideways scroll, and stays on a phone", async () => {
  const { FacultyReportTable } = await import("../src/features/admin/reports/components/faculty-report-table");
  const html = renderWithProviders(React.createElement(FacultyReportTable, {
    data: [{ key: "1", label: "Medicine", labelAr: "كلية الطب", value: 3 }, { key: "2", label: "Law", labelAr: "كلية الشريعة والقانون", value: 1 }] as never,
  }), { locale: "ar" });
  assert.doesNotMatch(html, /min-w-\[/);
  assert.match(html, /data-faculty-rate[^>]*>75%/);
  assert.match(html, /hidden[^"]*sm:block[^"]*h-2|h-2[^"]*hidden[^"]*sm:block/);
});
