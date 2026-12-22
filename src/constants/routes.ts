export const routes = {
  home: "/",
  login: "/login",
  register: "/register",
  verifyOtp: "/verify-otp",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",

  dashboard: "/dashboard",
  applications: "/applications",
  newApplication: "/applications/new",
  programs: "/programs",
  faculties: "/faculties",
  application: "/application",
  applicationSubmitted: "/application/submitted",
  documents: "/documents",
  status: "/status",
  profile: "/profile",
  notifications: "/notifications",
  unauthorized: "/unauthorized",
  socialResearch: "/social-research",
  
  admin: "/admin",
  adminApplications: "/admin/applications",
  adminManualReview: "/admin/manual-review",
  adminDocumentVerification: "/admin/document-verification",
  adminNotifications: "/admin/notifications",
  adminEmployeeNotifications: "/admin/employee-notifications",
  adminHeadNotifications: "/admin/head-notifications",
  adminDeanNotifications: "/admin/dean-notifications",
  adminUsers: "/admin/users",
  adminPrograms: "/admin/programs",
  adminFaculties: "/admin/faculties",
  adminDocumentTypes: "/admin/document-types",
  adminAiProviders: "/admin/ai-providers",
  adminApplicationTypes: "/admin/application-types",
  adminAdmissionCycles: "/admin/admission-cycles",
  adminBranches: "/admin/branches",
  adminReports: "/admin/reports",
  adminDeanReports: "/admin/dean-reports",
  adminDeanReportsAcademics: "/admin/dean-reports/academics",
  adminDeanReportsPerformance: "/admin/dean-reports/performance",
  adminDeanReportsRegistration: "/admin/dean-reports/registration",
  adminSecondarySchoolRecords: "/admin/secondary-school-records",
} as const;

export function withLocale(locale: string, path: string) {
  if (path === "/") {
    return `/${locale}`;
  }

  return `/${locale}${path}`;
}