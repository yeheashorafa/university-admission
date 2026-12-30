"use client";

import { AdminSidebar } from "@/components/layouts/admin-sidebar";
import { getAdminActivePath } from "@/components/layouts/active-path";
import { CompleteProfileAlert } from "@/components/shared/complete-profile-alert";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import { usePathname } from "@/i18n/navigation";

type AdminLayoutProps = {
  children: React.ReactNode;
};

/**
 * Shell for every admin page. It is rendered once by app/[locale]/admin/layout.tsx,
 * so the sidebar stays mounted while navigating between admin pages.
 */
export function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const { role } = useCurrentAuth();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AdminSidebar activePath={getAdminActivePath(pathname, role)} />

      <main className="min-h-screen w-full md:ps-72">
        <div className="mx-auto w-full max-w-[1280px] px-4 pb-6 pt-20 md:px-10 md:py-10">
          <CompleteProfileAlert />
          {children}
        </div>
      </main>
    </div>
  );
}
