"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { BarChart3 } from "lucide-react";
import { stripLocale } from "@/components/layouts/active-path";
import { routes, withLocale } from "@/constants/routes";
import { ReportsFilterBar } from "@/features/admin/reports/components/reports-filter-bar";
import { cn } from "@/lib/utils";
import { parseReportRange, reportRangeQuery } from "./report-range";

const TABS = [
  { key: "overview", href: routes.adminDeanReports },
  { key: "academics", href: routes.adminDeanReportsAcademics },
  { key: "performance", href: routes.adminDeanReportsPerformance },
] as const;

/** Header, tab links and date filter shared by the dean report pages. */
export function DeanReportsShell({ children }: { children: ReactNode }) {
  const t = useTranslations("admin.deanReports");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const range = parseReportRange(useSearchParams());
  const query = reportRangeQuery(range);
  const activePath = stripLocale(pathname);

  return (
    // The overview has its own dark design (see .dean-overview); the other tabs follow the app theme.
    <div className={cn("flex flex-col gap-8", activePath === routes.adminDeanReports && "dean-overview dark")}>
      <header className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <BarChart3 className="size-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-primary sm:text-3xl">{t("page.h11")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("page.p1")}</p>
          </div>
        </div>
      </header>

      <nav aria-label={t("tabs.label")} className="flex gap-2 overflow-x-auto border-b border-border">
        {TABS.map((tab) => {
          const isActive = activePath === tab.href;
          return (
            <Link
              key={tab.key}
              href={`${withLocale(locale, tab.href)}${query}`}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "whitespace-nowrap border-b-2 px-4 py-3 text-sm font-bold transition",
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

      {/* Keyed by the query so the inputs follow the URL on back and forward. */}
      <ReportsFilterBar
        key={query}
        dateOnly
        initialRange={range}
        onApply={(next) => router.push(`${pathname}${reportRangeQuery(next)}`, { scroll: false })}
      />

      {children}
    </div>
  );
}
