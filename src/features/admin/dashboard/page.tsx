"use client";

import { AdminLayout } from "@/components/layouts/admin-layout";
import { routes } from "@/constants/routes";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import { isAdmissionEmployee, isAdmissionDean, isDepartmentHead } from "@/constants/roles";
import { AdminDashboardHeader } from "./components/admin-dashboard-header";
import { AdminDashboardOverview } from "./components/admin-dashboard-overview";
import { EmployeeOperationalDashboard } from "./components/employee-operational-dashboard";
import { DepartmentHeadOperationalDashboard } from "./components/department-head-operational-dashboard";
import { DeanDashboard } from "./components/dean-dashboard";

export function AdminDashboardPage() {
  const { role } = useCurrentAuth();

  if (isAdmissionDean(role)) {
    return (
      <AdminLayout activePath={routes.admin}>
        <DeanDashboard />
      </AdminLayout>
    );
  }

  if (isDepartmentHead(role)) {
    return (
      <AdminLayout activePath={routes.admin}>
        <DepartmentHeadOperationalDashboard />
      </AdminLayout>
    );
  }

  if (isAdmissionEmployee(role)) {
    return (
      <AdminLayout activePath={routes.admin}>
        <EmployeeOperationalDashboard />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout activePath={routes.admin}>
      <div className="flex flex-col gap-8">
        <AdminDashboardHeader />
        <AdminDashboardOverview />
      </div>
    </AdminLayout>
  );
}