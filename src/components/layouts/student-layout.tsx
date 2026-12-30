"use client";

import { PortalFooter } from "@/components/layouts/portal-footer";
import { PortalNavbar } from "@/components/layouts/portal-navbar";
import { AiConsentPrompt } from "@/features/application/components/ai-consent-prompt";
import { getStudentActivePath } from "@/components/layouts/active-path";
import { usePathname } from "@/i18n/navigation";

type StudentLayoutProps = {
  children: React.ReactNode;
};

/**
 * Shell for the student pages. It is rendered once by app/[locale]/(student)/layout.tsx,
 * so the navbar and footer stay mounted while navigating between student pages.
 */
export function StudentLayout({ children }: StudentLayoutProps) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PortalNavbar activePath={getStudentActivePath(pathname)} />
      <div className="flex flex-1 flex-col">
        <AiConsentPrompt />
        {children}
      </div>
      <PortalFooter />
    </div>
  );
}
