import { RoleGuard } from "@/components/auth/role-guard";
import { userRoles } from "@/constants/roles";
import { DeanReportsShell } from "@/features/admin/dean-reports/dean-reports-shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={[userRoles.admissionDean]}>
      <DeanReportsShell>{children}</DeanReportsShell>
    </RoleGuard>
  );
}
