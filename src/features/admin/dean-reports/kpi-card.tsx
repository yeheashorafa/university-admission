import type { ReactNode } from "react";

export function KpiCard({
  title,
  icon,
  iconClassName,
  value,
  valueClassName,
  caption,
}: {
  title: string;
  icon: ReactNode;
  iconClassName: string;
  value: ReactNode;
  valueClassName: string;
  caption: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-muted-foreground">{title}</span>
        <div className={`flex size-9 items-center justify-center rounded-lg ${iconClassName}`}>{icon}</div>
      </div>
      <p className={`mt-4 text-3xl font-extrabold ${valueClassName}`}>{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{caption}</p>
    </div>
  );
}
