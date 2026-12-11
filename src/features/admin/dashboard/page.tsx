"use client";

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
      <>
        <DeanDashboard />
      </>
    );
  }

  if (isDepartmentHead(role)) {
    return (
      <>
        <DepartmentHeadOperationalDashboard />
      </>
    );
  }

  if (isAdmissionEmployee(role)) {
    return (
      <>
        <EmployeeOperationalDashboard />
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-8">
        <AdminDashboardHeader />
        <AdminDashboardOverview />
      </div>
    </>
  );
}