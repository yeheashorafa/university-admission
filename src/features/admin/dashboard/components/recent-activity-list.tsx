"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { routes, withLocale } from "@/constants/routes";
import { formatDateTime } from "@/lib/utils/application-formatters";
import type { AdminDashboardActivity } from "@/services/admin-dashboard.service";
import { DashboardCardShell } from "./dashboard-card-shell";
import { statusColor } from "./dashboard-chart-colors";

type RecentActivityListProps = {
  data?: AdminDashboardActivity[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
};

export function RecentActivityList({ data, isLoading, isError, onRetry }: RecentActivityListProps) {
  const t = useTranslations("admin.dashboard.overview");
  const statusT = useTranslations("admin.applicationWorkflow.statuses");
  const rolesT = useTranslations("admin.roles");
  const locale = useLocale();

  const items = data ?? [];

  const roleLabel = (role: string | null) => {
    if (!role) return t("activity.system");
    return rolesT.has(role) ? rolesT(role) : role;
  };

  return (
    <DashboardCardShell
      title={t("activity.title")}
      description={t("activity.description")}
      isLoading={isLoading}
      isError={isError}
      isEmpty={items.length === 0}
      onRetry={onRetry}
      skeletonClassName="h-72"
    >
      <ul className="divide-y divide-border">
        {items.map((item, index) => (
          <li
            key={`${item.application_id}-${item.changed_at}-${index}`}
            className="flex flex-col gap-2 py-3 md:flex-row md:items-center md:justify-between"
          >
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Link
                href={withLocale(locale, `${routes.adminApplications}/${item.application_id}`)}
                className="font-bold text-primary hover:underline"
              >
                {item.application_number ?? `#${item.application_id}`}
              </Link>
              <StatusPill status={item.old_status} label={statusT(item.old_status)} />
              <ArrowRight className="size-4 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
              <StatusPill status={item.new_status} label={statusT(item.new_status)} />
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span>{roleLabel(item.actor_role)}</span>
              <time dateTime={item.changed_at ?? undefined}>
                {formatDateTime(item.changed_at, locale)}
              </time>
            </div>
          </li>
        ))}
      </ul>
    </DashboardCardShell>
  );
}

function StatusPill({ status, label }: { status: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-foreground">
      <span
        className="size-2 rounded-full"
        style={{ backgroundColor: statusColor(status) }}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
