export const ENDPOINTS = {
  auth: {
    login: "/auth/login",
    register: "/auth/register",
    registerDetails: "/auth/register/details",
    registerConfirm: "/auth/register/confirm",
    registerCancel: "/auth/register/cancel",
    lookupSecondaryRecord: "/auth/secondary-record/lookup",
    me: "/auth/me",
    locale: "/auth/locale",
    refresh: "/auth/refresh",
    logout: "/auth/logout",
    sendOtp: "/auth/send-otp",
    verifyOtp: "/auth/verify-otp",
    emailVerificationNotification: "/auth/email/verification-notification",
    emailVerify: (id: string | number, hash: string) =>
      `/auth/email/verify/${id}/${hash}`,
  },
  public: {
    admissionCycles: "/public/admission-cycles",
    faculties: "/public/faculties",
    facultyPrograms: (facultyId: string | number) =>
      `/public/faculties/${facultyId}/programs`,
    documentTypes: "/public/document-types",
    // Backend Gap: Check if backend provides GET /public/application-types
    applicationTypes: "/public/application-types",
    branches: "/public/branches",
  },
  student: {
    aiConsent: "/student/ai-consent",
    dashboard: "/student/dashboard",
    applications: "/student/applications",
    eligibility: "/student/eligibility",
    applicationDetail: (id: string | number) => `/student/applications/${id}`,
    updateApplication: (id: string | number) => `/student/applications/${id}`,
    updatePreferences: (id: string | number) =>
      `/student/applications/${id}/preferences`,
    documentPledges: (id: string | number) =>
      `/student/applications/${id}/document-pledges`,
    submitApplication: (id: string | number) =>
      `/student/applications/${id}/submit`,
    documentChecklist: (id: string | number) =>
      `/student/applications/${id}/document-checklist`,
    profile: "/student/profile",
    socialInformation: "/student/social-information",
    /** Saves the secondary school data the student types when no record was imported. */
    secondaryRecord: "/student/secondary-record",
    secondarySchoolRecords: "/student/secondary_school_records",
    secondarySchoolRecordsUpdate: (id: string | number) =>
      `/student/secondary_school_records/${id}`,
    documents: "/student/documents",
    documentDetail: (id: string | number) => `/student/documents/${id}`,
    deleteDocument: (id: string | number) => `/student/documents/${id}`,
    attachDocument: (applicationId: string | number, documentId: string | number) =>
      `/student/applications/${applicationId}/documents/${documentId}/attach`,
    notifications: "/student/notifications",
    readNotification: (id: string | number) => `/student/notifications/${id}/read`,
    readAllNotifications: "/student/notifications/read-all",
    deleteNotification: (id: string | number) => `/student/notifications/${id}`,
  },
  admissionEmployee: {
    applications: "/admission_employee/applications",
    applicationDetail: (id: string | number) =>
      `/admission_employee/applications/${id}`,
    /** Returns a temporary signed link to the document's file. */
    documentFile: (documentId: string | number) =>
      `/admission_employee/documents/${documentId}`,
    forward: (id: string | number) =>
      `/admission_employee/applications/${id}/forward`,
    requestRevision: (id: string | number) =>
      `/admission_employee/applications/${id}/request-revision`,
    accept: (id: string | number) =>
      `/admission_employee/applications/${id}/accept`,
    reject: (id: string | number) =>
      `/admission_employee/applications/${id}/reject`,
    verifyAi: (id: string | number) =>
      `/admission_employee/applications/${id}/verify-ai`,
    confirmSecondaryRecord: (id: string | number) =>
      `/admission_employee/applications/${id}/secondary-record/confirm`,
    editSecondaryRecord: (id: string | number) =>
      `/admission_employee/applications/${id}/secondary-record`,
    returnSecondaryRecord: (id: string | number) =>
      `/admission_employee/applications/${id}/secondary-record/return`,
    comments: (id: string | number) =>
      `/admission_employee/applications/${id}/comments`,
    verifyDocument: (documentId: string | number) =>
      `/admission_employee/documents/${documentId}/verify`,
    updateComment: (id: string | number, commentId: string | number) =>
      `/admission_employee/applications/${id}/comments/${commentId}`,
    deleteComment: (id: string | number, commentId: string | number) =>
      `/admission_employee/applications/${id}/comments/${commentId}`,
    notifications: "/admission_employee/notifications",
    readNotification: (id: string | number) =>
      `/admission_employee/notifications/${id}/read`,
    readAllNotifications: "/admission_employee/notifications/read-all",
    deleteNotification: (id: string | number) =>
      `/admission_employee/notifications/${id}`,
  },
  departmentHead: {
    applications: "/department_head/applications",
    applicationDetail: (id: string | number) =>
      `/department_head/applications/${id}`,
    accept: (id: string | number) =>
      `/department_head/applications/${id}/accept`,
    reject: (id: string | number) =>
      `/department_head/applications/${id}/reject`,
    notifications: "/department_head/notifications",
    readNotification: (id: string | number) =>
      `/department_head/notifications/${id}/read`,
    readAllNotifications: "/department_head/notifications/read-all",
    deleteNotification: (id: string | number) =>
      `/department_head/notifications/${id}`,
  },
  admissionDean: {
    dashboard: "/admission_dean/dashboard",
    notifications: "/admission_dean/notifications",
    readNotification: (id: string | number) =>
      `/admission_dean/notifications/${id}/read`,
    readAllNotifications: "/admission_dean/notifications/read-all",
    deleteNotification: (id: string | number) =>
      `/admission_dean/notifications/${id}`,
    reports: {
      byStatus: "/admission_dean/reports/applications/by-status",
      byFaculty: "/admission_dean/reports/applications/by-faculty",
      byProgram: "/admission_dean/reports/applications/by-program",
      timeInStatus: "/admission_dean/reports/applications/time-in-status",
      uploadVolume: "/admission_dean/reports/documents/upload-volume",
      acceptanceRate: "/admission_dean/reports/applications/acceptance-rate",
      registration: "/admission_dean/reports/registration",
      faculties: "/admission_dean/reports/faculties",
      faculty: (id: string | number) => `/admission_dean/reports/faculties/${id}`,
      stalled: "/admission_dean/reports/applications/stalled",
      gender: "/admission_dean/reports/gender",
    },
  },
  admin: {
    dashboard: "/admin/dashboard",
    aiProviders: "/admin/ai-providers",
    aiProvider: (id: number) => `/admin/ai-providers/${id}`,
    aiAutoApproval: "/admin/ai-providers/auto-approval",
    aiQueueManualReview: "/admin/applications/ai-queue/manual-review",
    applications: "/admin/applications",
    applicationDetail: (id: string | number) => `/admin/applications/${id}`,
    assignReviewer: (id: string | number) =>
      `/admin/applications/${id}/assign-reviewer`,
    cancelApplication: (id: string | number) => `/admin/applications/${id}/cancel`,
    changeApplicationProgram: (id: string | number) =>
      `/admin/applications/${id}/program`,
    users: "/admin/users",
    userDetail: (id: string | number) => `/admin/users/${id}`,
    faculties: "/admin/faculties",
    programs: "/admin/programs",
    admissionCycles: "/admin/admission-cycles",
    documentTypes: "/admin/document-types",
    applicationTypes: "/admin/application-types",
    secondarySchoolRecordsImport: "/admin/secondary-school-records/import",
    reports: {
      byStatus: "/admin/reports/applications/by-status",
      byFaculty: "/admin/reports/applications/by-faculty",
      byProgram: "/admin/reports/applications/by-program",
      timeInStatus: "/admin/reports/applications/time-in-status",
      uploadVolume: "/admin/reports/documents/upload-volume",
      acceptanceRate: "/admin/reports/applications/acceptance-rate",
    },
    notifications: "/admin/notifications",
    readNotification: (id: string | number) => `/admin/notifications/${id}/read`,
    readAllNotifications: "/admin/notifications/read-all",
    deleteNotification: (id: string | number) => `/admin/notifications/${id}`,
    branches: {
      index: "/admin/branches",
      store: "/admin/branches",
      show: (id: string | number) => `/admin/branches/${id}`,
      update: (id: string | number) => `/admin/branches/${id}`,
      destroy: (id: string | number) => `/admin/branches/${id}`,
    },
  },
} as const;
