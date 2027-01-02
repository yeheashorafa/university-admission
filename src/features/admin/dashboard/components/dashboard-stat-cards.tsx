"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CancelledAcceptances, richValue, useCountText, useDecidedText } from "@/features/admin/dean-reports/dean-figures";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AdminDashboardCards } from "@/services/admin-dashboard.service";

type StatCard = {
  id: Exclude<keyof AdminDashboardCards, "submitted_this_week" | "overdue_after_days" | "stalled" | "stalled_after_days" | "acceptance_rate_numerator" | "acceptance_rate_denominator" | "cancelled_acceptances">;
  value: string;
  hint?: ReactNode;
  /** One more line, for something to look into. */
  note?: ReactNode;
  danger?: boolean;
};

/** Figures that wait on someone lead; the rest is context. */
const ACTION_CARDS: StatCard["id"][] = ["overdue", "under_review", "forwarded_to_department_head", "documents_awaiting_verification"];

type DashboardStatCardsProps = {
  cards?: AdminDashboardCards;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
};

export function DashboardStatCards({ cards, isError, onRetry }: DashboardStatCardsProps) {
  const t = useTranslations("admin.dashboard.overview");
  const decidedText = useDecidedText();
  const countText = useCountText();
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
          value: format(cards.total_submitted),
        },
        {
          id: "submitted_today",
          value: format(cards.submitted_today),
          hint: t("cards.submittedWeekHint", { week: format(cards.submitted_this_week) }),
        },
        { id: "under_review", value: format(cards.under_review) },
        {
          id: "forwarded_to_department_head",
          value: format(cards.forwarded_to_department_head),
        },
        {
          // «متوقفة»: the shared stalled definition. An older server without it shows a dash, not its other count.
          id: "overdue",
          value: cards.stalled === undefined ? "—" : format(cards.stalled),
          hint: cards.stalled_after_days === undefined ? undefined : t.rich("cards.overdueHint", { days: richValue(countText("days", cards.stalled_after_days)) }),
          danger: (cards.stalled ?? 0) > 0,
        },
        {
          id: "acceptance_rate",
          value: cards.acceptance_rate === null ? "—" : `${format(cards.acceptance_rate)}%`,
          hint: cards.acceptance_rate === null
            ? t("cards.noDecisions")
            : cards.acceptance_rate_numerator != null && cards.acceptance_rate_denominator != null
              ? decidedText(cards.acceptance_rate_numerator, cards.acceptance_rate_denominator)
              : undefined,
          note: <CancelledAcceptances count={cards.cancelled_acceptances} />,
        },
        {
          id: "documents_awaiting_verification",
          value: format(cards.documents_awaiting_verification),
        },
        {
          id: "students_registered",
          value: format(cards.students_registered),
        },
      ]
    : null;

  const ordered = items && [
    ...ACTION_CARDS.map((id) => items.find((item) => item.id === id)!),
    ...items.filter((item) => !ACTION_CARDS.includes(item.id)),
  ];

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {(ordered ?? Array.from({ length: 8 }, () => null)).map((item, index) =>
        item === null ? (
          <div key={index} role="status" aria-label={t("loading")} className="rounded-xl border border-border bg-card p-4">
            <Skeleton className="mb-2 h-4 w-28 max-w-full" />
            <Skeleton className="h-8 w-20" />
          </div>
        ) : (
          <article
            key={item.id}
            data-testid={`dashboard-card-${item.id}`}
            className={cn(
              "flex flex-col rounded-xl border p-4",
              item.danger
                ? "border-destructive/40 bg-destructive/5"
                : ACTION_CARDS.includes(item.id)
                  ? "border-border bg-card card-shadow"
                  : "border-border bg-muted/40",
            )}
          >
            <p className="text-sm font-medium text-muted-foreground">{t(`cards.${item.id}`)}</p>
            <p className={cn("mt-1 text-3xl font-bold tabular-nums", item.danger ? "text-destructive" : "text-foreground")}>
              {item.value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{t(`scope.${item.id}`)}</p>
            {item.hint ? <p className="mt-1 text-xs text-muted-foreground">{item.hint}</p> : null}
            {item.note ? <div className="text-xs">{item.note}</div> : null}
          </article>
        ),
      )}
    </div>
  );
}
