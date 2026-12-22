import { RoleGuard } from "@/components/auth/role-guard";
import { userRoles } from "@/constants/roles";
import { DeanNotificationsPage } from "@/features/admin/dean-notifications/page";

export default function Page() {
  return (
    <RoleGuard allowedRoles={[userRoles.admissionDean]}>
      <DeanNotificationsPage />
    </RoleGuard>
  );
}
