import { RoleGuard } from "@/components/auth/role-guard";
import { AdminLayout } from "@/components/layouts/admin-layout";
import { adminRoles } from "@/constants/roles";

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={adminRoles}>
      <AdminLayout>{children}</AdminLayout>
    </RoleGuard>
  );
}
