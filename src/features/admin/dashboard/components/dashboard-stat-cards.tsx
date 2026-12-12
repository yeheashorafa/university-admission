"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  AlarmClockOff,
  CalendarDays,
  FileClock,
  FileSearch,
  GraduationCap,
  Percent,
  Send,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AdminDashboardCards } from "@/services/admin-dashboard.service";

type StatCard = {
  id: Exclude<keyof AdminDashboardCards, "submitted_this_week" | "overdue_after_days">;
  icon: LucideIcon;
  value: string;
  hint?: string;
  tone: "default" | "warning" | "danger" | "success";
};

const toneClasses: Record<StatCard["tone"], { icon: string; value: string; card: string }> = {
  default: { icon: "bg-secondary/10 text-secondary", value: "text-foreground", card: "bg-card" },
  success: { icon: "bg-primary/10 text-primary", value: "text-foreground", card: "bg-card" },
  warning: { icon: "bg-accent text-accent-foreground", value: "text-foreground", card: "bg-card" },
  danger: { icon: "bg-destructive/10 text-destructive", value: "text-destructive", card: "bg-destructive/5" },
};

type DashboardStatCardsProps = {
  cards?: AdminDashboardCards;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
};

export function DashboardStatCards({ cards, isError, onRetry }: DashboardStatCardsProps) {
  const t = useTranslations("admin.dashboard.overview");
  const locale = useLocale();
  const numberFormat = new Intl.NumberFormat(locale.startsWith("ar") ? "ar-EG-u-nu-latn" : locale);
  const format = (value: number) => numberFormat.format(value);

  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-6 text-center"
      >
        <p className="text-sm text-foreground">{t("error")}</p>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-muted"
        >
          {t("retry")}
        </button>
      </div>
    );
  }

  const items: StatCard[] | null = cards
    ? [
        {
          id: "total_submitted",
          icon: FileSearch,
          value: format(cards.total_submitted),
          tone: "default",
        },
        {
          id: "submitted_today",
          icon: CalendarDays,
          value: format(cards.submitted_today),
          hint: t("cards.submittedWeekHint", { week: format(cards.submitted_this_week) }),
          tone: "default",
        },
        { id: "under_review", icon: FileClock, value: format(cards.under_review), tone: "warning" },
        {
          id: "forwarded_to_department_head",
          icon: Send,
          value: format(cards.forwarded_to_department_head),
          tone: "warning",
        },
        {
          id: "overdue",
          icon: AlarmClockOff,
          value: format(cards.overdue),
          hint: t("cards.overdueHint", { days: format(cards.overdue_after_days) }),
          tone: cards.overdue > 0 ? "danger" : "default",
        },
        {
          id: "acceptance_rate",
          icon: Percent,
          value: cards.acceptance_rate === null ? "—" : `${format(cards.acceptance_rate)}%`,
          hint: cards.acceptance_rate === null ? t("cards.noDecisions") : undefined,
          tone: "success",
        },
        {
          id: "documents_awaiting_verification",
          icon: UserCheck,
          value: format(cards.documents_awaiting_verification),
          tone: "default",
        },
        {
          id: "students_registered",
          icon: GraduationCap,
          value: format(cards.students_registered),
          tone: "success",
        },
      ]
    : null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {(items ?? Array.from({ length: 8 }, () => null)).map((item, index) =>
        item === null ? (
          <div
            key={index}
            role="status"
            aria-label={t("loading")}
            className="rounded-2xl border border-border bg-card p-5"
          >
            <Skeleton className="mb-6 size-10" />
            <Skeleton className="mb-2 h-4 w-28" />
            <Skeleton className="h-8 w-20" />
          </div>
        ) : (
          <article
            key={item.id}
            data-testid={`dashboard-card-${item.id}`}
            className={cn(
              "rounded-2xl border border-border p-5 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]",
              toneClasses[item.tone].card,
            )}
          >
            <div
              className={cn(
                "mb-5 flex size-10 items-center justify-center rounded-lg",
                toneClasses[item.tone].icon,
              )}
            >
              <item.icon className="size-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">{t(`cards.${item.id}`)}</p>
            <p className={cn("mt-1 text-3xl font-bold tabular-nums", toneClasses[item.tone].value)}>
              {item.value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{t(`scope.${item.id}`)}</p>
            {item.hint ? <p className="mt-2 text-xs text-muted-foreground">{item.hint}</p> : null}
          </article>
        ),
      )}
    </div>
  );
}
