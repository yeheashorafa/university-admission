export const queryKeys = {
  auth: {
    currentUser: ["auth", "current-user"] as const,
  },

  programs: {
    all: ["programs"] as const,
    list: (params?: unknown) => ["programs", "list", params] as const,
    details: (programId: string) => ["programs", "details", programId] as const,
  },

  application: {
    myApplication: ["application", "my-application"] as const,
    status: ["application", "status"] as const,
  },

  documents: {
    myDocuments: ["documents", "my-documents"] as const,
  },

  notifications: {
    myNotifications: (params?: unknown) =>
      ["notifications", "my-notifications", params] as const,
  },


  profile: {
    myProfile: ["profile", "my-profile"] as const,
    secondarySchoolRecord: ["profile", "secondary-school-record"] as const,
  },

  socialInformation: {
    mySocialInformation: ["social-information", "my-social-information"] as const,
  },

  publicCatalog: {
    faculties: ["publicCatalog", "faculties"] as const,
    facultyPrograms: (facultyId?: string | number) => ["publicCatalog", "facultyPrograms", facultyId] as const,
    allPrograms: ["publicCatalog", "allPrograms"] as const,
    documentTypes: ["publicCatalog", "documentTypes"] as const,
    applicationTypes: ["publicCatalog", "applicationTypes"] as const,
    admissionCycles: ["publicCatalog", "admissionCycles"] as const,
    branches: ["publicCatalog", "branches"] as const,
  },

  student: {
    aiConsent: (studentId?: string | number) => ["student", "ai-consent", studentId] as const,
    dashboard: ["student", "dashboard"] as const,
    eligibility: (cycleId: string | number) => ["student", "eligibility", String(cycleId)] as const,
    applications: ["student", "applications"] as const,
    applicationDetail: (id: string | number) => ["student", "applications", String(id)] as const,
    documentChecklist: (id: string | number) => ["student", "document-checklist", String(id)] as const,
  },

  admin: {
    aiProviders: ["admin", "ai-providers"] as const,
    dashboardStats: ["admin", "dashboard-stats"] as const,
    adminDashboard: ["admin", "dashboard-summary"] as const,
    deanDashboard: ["admin", "dean-dashboard"] as const,
    applications: (params?: unknown) =>
      ["admin", "applications", params] as const,
    applicationsPage: (params?: unknown) =>
      ["admin", "applications", "page", params] as const,
    applicationDetails: (applicationId: string | number) =>
      ["admin", "applications", String(applicationId)] as const,
    programs: (params?: unknown) => ["admin", "programs", params] as const,
    users: (params?: unknown) => ["admin", "users", params] as const,
    faculties: () => ["admin", "faculties"] as const,
    facultiesPage: (params?: unknown) => ["admin", "faculties", "page", params] as const,
    documentTypes: () => ["admin", "documentTypes"] as const,
    documentTypesPage: (params?: unknown) => ["admin", "documentTypes", "page", params] as const,
    applicationTypes: () => ["admin", "applicationTypes"] as const,
    applicationTypesPage: (params?: unknown) => ["admin", "applicationTypes", "page", params] as const,
    branchesPage: (params?: unknown) => ["admin", "branches", "page", params] as const,
    programsPage: (params?: unknown) => ["admin", "programs", "page", params] as const,
  },

  employee: {
    applications: (params?: unknown) => ["employee", "applications", params] as const,
    applicationsPage: (params?: unknown) => ["employee", "applications", "page", params] as const,
    applicationDetail: (id: string | number) => ["employee", "applications", String(id)] as const,
    manualReview: (params?: unknown) => ["employee", "manual-review", params] as const,
    notifications: ["employee", "notifications"] as const,
  },

  departmentHead: {
    applications: (params?: unknown) => ["departmentHead", "applications", params] as const,
    applicationsPage: (params?: unknown) => ["departmentHead", "applications", "page", params] as const,
    applicationDetail: (id: string | number) => ["departmentHead", "applications", String(id)] as const,
    notifications: ["departmentHead", "notifications"] as const,
  },

  admissionDean: {
    dashboard: ["admissionDean", "dashboard"] as const,
    notifications: ["admissionDean", "notifications"] as const,
    reports: {
      byStatus: (range?: { from?: string; to?: string }) =>
        ["admissionDean", "reports", "byStatus", range?.from ?? "all", range?.to ?? "all"] as const,
      byFaculty: (range?: { from?: string; to?: string }) =>
        ["admissionDean", "reports", "byFaculty", range?.from ?? "all", range?.to ?? "all"] as const,
      byProgram: (range?: { from?: string; to?: string }) =>
        ["admissionDean", "reports", "byProgram", range?.from ?? "all", range?.to ?? "all"] as const,
      timeInStatus: (range?: { from?: string; to?: string }) =>
        ["admissionDean", "reports", "timeInStatus", range?.from ?? "all", range?.to ?? "all"] as const,
      uploadVolume: (range?: { from?: string; to?: string }) =>
        ["admissionDean", "reports", "uploadVolume", range?.from ?? "all", range?.to ?? "all"] as const,
      acceptanceRate: (range?: { from?: string; to?: string }) =>
        ["admissionDean", "reports", "acceptanceRate", range?.from ?? "all", range?.to ?? "all"] as const,
    },
  },

  documentVerification: {
    queue: (params?: unknown) => ["documentVerification", "queue", params] as const,
  },
};