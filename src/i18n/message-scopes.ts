/**
 * The message paths each page area sends to the browser, on top of the shared ones (see `pickMessages`).
 * Written by `npx tsx scripts/generate-message-scopes.ts` from the code of each area and checked by
 * tests/regression-audit.test.ts: run the script again after a page starts to use other messages.
 */
export const SHARED_MESSAGES = ["common","navigation","errorPage","notFoundPage"] as const;

export const AREA_MESSAGES = {
  root: ["errors"],
  admin: ["admin", "adminAiProviders", "adminErrorPage", "application.steps", "auth.nationalId", "dashboard.underReview", "dashboard.viewAll", "errors", "notifications", "profile.unavailable", "programsDetails.faculty", "reports", "studentStatusWorkflow.average", "studentStatusWorkflow.currentStatus", "studentStatusWorkflow.program"],
  student: ["admin.applicationWorkflow", "admin.notifications", "admin.secondaryRecordReview", "admin.totalApplications", "adminAiProviders.cancel", "adminAiProviders.retry", "application", "applicationSubmitted", "applicationsPage.page", "dashboard", "documents", "errors", "footer.portalFooter", "footer.quickLinks", "notifications", "pages.page", "profile", "programsDetails.faculty", "socialResearch", "studentAiConsent", "studentStatusWorkflow"],
  auth: ["auth", "errors", "footer.portalFooter", "footer.quickLinks", "notifications"],
  landing: ["admin.documentVerification", "admin.manualReview", "application.programOptions", "application.steps", "errors", "footer.portalFooter", "footer.quickLinks", "landing.landingAdmissionWorkflow", "landing.landingAiVerificationPreview", "landing.landingFacultiesPreview", "landing.landingFinalCta", "landing.landingPortalHero", "landing.quickServices", "notifications", "programsPage.branches", "programsPage.faculties"],
  programs: ["errors", "footer.portalFooter", "footer.quickLinks", "notifications", "programsDetails", "programsPage"],
  faculties: ["errors", "footer.portalFooter", "footer.quickLinks", "notifications", "programsPage"],
  application: ["application", "documents", "errors", "profile", "studentAiConsent"],
  unauthorized: ["errors", "footer.portalFooter", "footer.quickLinks", "notifications"],
} as const;

export type MessageArea = keyof typeof AREA_MESSAGES;
