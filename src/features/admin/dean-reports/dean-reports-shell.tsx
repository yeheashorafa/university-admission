"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { PageHeader } from "@/components/common/page-header";
import { stripLocale } from "@/components/layouts/active-path";
import { routes, withLocale } from "@/constants/routes";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "overview", href: routes.adminDeanReports },
  { key: "academics", href: routes.adminDeanReportsAcademics },
  { key: "performance", href: routes.adminDeanReportsPerformance },
  { key: "registration", href: routes.adminDeanReportsRegistration },
] as const;

/** Header and tab links shared by the dean report pages. */
export function DeanReportsShell({ children }: { children: ReactNode }) {
  const t = useTranslations("admin.deanReports");
  const locale = useLocale();
  const activePath = stripLocale(usePathname());

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={t("page.h11")} description={t("page.p1")} />

      <nav aria-label={t("tabs.label")} className="grid grid-cols-2 border-b border-border sm:flex sm:gap-2">
        {TABS.map((tab) => {
          // A faculty page sits under the faculties tab.
          const isActive =
            activePath === tab.href || (tab.key === "academics" && activePath.startsWith(`${tab.href}/`));
          return (
            <Link
              key={tab.key}
              href={withLocale(locale, tab.href)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "border-b-2 px-2 py-3 text-sm font-bold sm:whitespace-nowrap sm:px-4",
                isActive
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-primary",
              )}
            >
              {t(`tabs.${tab.key}`)}
            </Link>
          );
        })}
      </nav>

      {children}
    </div>
  );
}
