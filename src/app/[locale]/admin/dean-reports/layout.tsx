import { Suspense } from "react";
import { RoleGuard } from "@/components/auth/role-guard";
import { userRoles } from "@/constants/roles";
import { DeanReportsShell } from "@/features/admin/dean-reports/dean-reports-shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={[userRoles.admissionDean]}>
      {/* The shell and tabs read the filter from the URL. */}
      <Suspense>
        <DeanReportsShell>{children}</DeanReportsShell>
      </Suspense>
    </RoleGuard>
  );
}
