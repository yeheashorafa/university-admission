import { RoleGuard } from "@/components/auth/role-guard";
import { AdminLayout } from "@/components/layouts/admin-layout";
import { ScopedMessages } from "@/components/providers/scoped-messages";
import { adminRoles } from "@/constants/roles";

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ScopedMessages area="admin">
      <RoleGuard allowedRoles={adminRoles}>
        <AdminLayout>{children}</AdminLayout>
      </RoleGuard>
    </ScopedMessages>
  );
}
