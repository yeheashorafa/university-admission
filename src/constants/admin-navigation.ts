import {
  BarChart3,
  CalendarDays,
  Bell,
  ChartBar,
  Building2,
  FileCheck2,
  FileSearch,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Users,
  LayoutDashboard,
  ShieldCheck,
} from "lucide-react";
import { routes } from "@/constants/routes";
import { userRoles, type UserRole } from "@/constants/roles";

export type AdminNavigationItem = {
  labelKey: string;
  href: string;
  icon: typeof BarChart3;
  allowedRoles: UserRole[];
};

export const adminNavigationItems: AdminNavigationItem[] = [
  {
    labelKey: "dashboard",
    href: routes.admin,
    icon: LayoutDashboard,
    allowedRoles: [
      userRoles.admin,
      userRoles.admissionDean,
      userRoles.departmentHead,
      userRoles.admissionEmployee,
    ],
  },
  {
    labelKey: "reports",
    href: routes.adminReports,
    icon: BarChart3,
    allowedRoles: [userRoles.admin],
  },
  {
    labelKey: "deanReports",
    href: routes.adminDeanReports,
    icon: ChartBar,
    allowedRoles: [userRoles.admissionDean],
  },
  {
    labelKey: "applications",
    href: routes.adminApplications,
    icon: FileSearch,
    allowedRoles: [userRoles.admin, userRoles.departmentHead, userRoles.admissionEmployee],
  },
  {
    labelKey: "manualReview",
    href: routes.adminManualReview,
    icon: FileCheck2,
    allowedRoles: [userRoles.admin, userRoles.departmentHead, userRoles.admissionEmployee],
  },
  {
    labelKey: "documentVerification",
    href: routes.adminDocumentVerification,
    icon: FileSearch,
    allowedRoles: [userRoles.admissionEmployee],
  },
  {
    labelKey: "tawjihiImport",
    href: routes.adminSecondarySchoolRecords,
    icon: FileSpreadsheet,
    allowedRoles: [userRoles.admin],
  },
  {
    labelKey: "users",
    href: routes.adminUsers,
    icon: Users,
    allowedRoles: [userRoles.admin],
  },
  {
    labelKey: "notifications",
    href: routes.adminNotifications,
    icon: Bell,
    allowedRoles: [userRoles.admin],
  },
  {
    labelKey: "employeeNotifications",
    href: routes.adminEmployeeNotifications,
    icon: Bell,
    allowedRoles: [userRoles.admissionEmployee],
  },
  {
    labelKey: "headNotifications",
    href: routes.adminHeadNotifications,
    icon: Bell,
    allowedRoles: [userRoles.departmentHead],
  },
  {
    labelKey: "deanNotifications",
    href: routes.adminDeanNotifications,
    icon: Bell,
    allowedRoles: [userRoles.admissionDean],
  },
  {
    labelKey: "aiProviders",
    href: routes.adminAiProviders,
    icon: ShieldCheck,
    allowedRoles: [userRoles.admin],
  },
  {
    labelKey: "masterData.faculties",
    href: routes.adminFaculties,
    icon: Building2,
    allowedRoles: [userRoles.admin],
  },
  {
    labelKey: "masterData.programs",
    href: routes.adminPrograms,
    icon: GraduationCap,
    allowedRoles: [userRoles.admin],
  },
  {
    labelKey: "masterData.documentTypes",
    href: routes.adminDocumentTypes,
    icon: FileText,
    allowedRoles: [userRoles.admin],
  },
  {
    labelKey: "masterData.applicationTypes",
    href: routes.adminApplicationTypes,
    icon: FileSpreadsheet,
    allowedRoles: [userRoles.admin],
  },
  {
    labelKey: "masterData.admissionCycles",
    href: routes.adminAdmissionCycles,
    icon: CalendarDays,
    allowedRoles: [userRoles.admin],
  },
  {
    labelKey: "masterData.branches",
    href: routes.adminBranches,
    icon: Building2,
    allowedRoles: [userRoles.admin],
  },
];

export function getAdminNavigationItems(role?: string | null) {
  if (!role) return [];

  return adminNavigationItems.filter((item) =>
    item.allowedRoles.includes(role as UserRole)
  );
}