import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Stat = {
  key: string;
  label: ReactNode;
  value: ReactNode;
  /** What the figure covers, when it is not everything. */
  note?: ReactNode;
};

/** Summary figures of a page in one card, divided by hairlines, so they do not push the content off screen. */
export function StatStrip({ stats }: { stats: Stat[] }) {
  return (
    <section
      className={cn(
        "grid gap-px overflow-hidden rounded-xl border border-border bg-border",
        stats.length === 3 ? "grid-cols-3" : "grid-cols-2 lg:grid-cols-4",
      )}
    >
      {stats.map((stat) => (
        <article key={stat.key} className="flex min-w-0 flex-col bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground sm:text-sm">{stat.label}</p>
          <p className="mt-auto pt-1 text-2xl font-bold tabular-nums text-foreground">{stat.value}</p>
          {stat.note ? <p className="text-xs text-muted-foreground">{stat.note}</p> : null}
        </article>
      ))}
    </section>
  );
}
