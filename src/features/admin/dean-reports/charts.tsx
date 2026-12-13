import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

/*
 * Dean-only bar charts in plain HTML, filled with the theme's primary colour like the admin
 * dashboard's bars. Every value is written as text, and nothing here animates.
 */
const FILL = "bg-primary";

export type ChartDatum = {
  key: string;
  label: string;
  /** Null when the backend has no figure: the row is listed without a bar. */
  value: number | null;
  text: string;
};

const share = (value: number | null, max: number) => (value && max > 0 ? value / max : 0);
const largest = (data: ChartDatum[]) => Math.max(0, ...data.map((item) => item.value ?? 0));

/** Horizontal bars, largest first, or in the order given for stages that have one. */
export function BarList({ data, keepOrder = false }: { data: ChartDatum[]; keepOrder?: boolean }) {
  const max = largest(data);

  return (
    <ul data-chart="bars" className="space-y-3 p-5">
      {(keepOrder ? data : [...data].sort((a, b) => (b.value ?? -1) - (a.value ?? -1)))
        .map((item) => (
          <li key={item.key} title={`${item.label}: ${item.text}`}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span data-label className="min-w-0 break-words text-foreground">{item.label}</span>
              <span data-value className="shrink-0 font-semibold tabular-nums text-foreground">{item.text}</span>
            </div>
            <div aria-hidden="true" className="h-3 border-s border-border">
              <div
                className={`h-full rounded-e-[4px] ${FILL}`}
                style={{ width: `${share(item.value, max) * 100}%`, minWidth: item.value ? 2 : 0 }}
              />
            </div>
          </li>
        ))}
    </ul>
  );
}

/** Columns for ordered buckets: the order given is kept. */
export function ColumnChart({ data }: { data: ChartDatum[] }) {
  const max = largest(data);

  return (
    <ul data-chart="columns" className="flex gap-3 p-5">
      {data.map((item) => (
        <li key={item.key} title={`${item.label}: ${item.text}`} className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-40 flex-col items-center justify-end border-b border-border">
            <span data-value className="mb-1 text-sm font-semibold tabular-nums text-foreground">{item.text}</span>
            <div
              aria-hidden="true"
              className={`w-6 rounded-t-[4px] ${FILL}`}
              style={{ height: `${share(item.value, max) * 8}rem`, minHeight: item.value ? 2 : 0 }}
            />
          </div>
          <span data-label className="mt-2 text-center text-xs text-muted-foreground">{item.label}</span>
        </li>
      ))}
    </ul>
  );
}

export function ChartCard({
  title,
  description,
  note,
  children,
}: {
  title: string;
  description?: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[28px] border border-border bg-card shadow-[0px_12px_35px_rgba(118,188,33,0.07)]">
      <div className="border-b border-border bg-muted/60 px-5 py-4">
        <h2 className="text-xl font-bold text-primary">{title}</h2>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children}
      {note ? <p className="border-t border-border px-5 py-3 text-xs leading-5 text-muted-foreground">{note}</p> : null}
    </section>
  );
}

/** The chart's figures as a real table, for screen readers and for anyone who wants the rows. */
export function ShowAsTable({ children }: { children: ReactNode }) {
  const t = useTranslations("admin.deanReports");

  return (
    <details className="min-w-0">
      <summary className="cursor-pointer px-5 py-3 text-sm font-semibold text-muted-foreground hover:text-primary">
        {t("showAsTable")}
      </summary>
      {children}
    </details>
  );
}
