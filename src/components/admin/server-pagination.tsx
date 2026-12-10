"use client";

import { cn } from "@/lib/utils";

type ServerPaginationProps = {
  currentPage: number;
  lastPage: number;
  total: number;
  perPage: number;
  infoLabel: (range: { from: number; to: number; total: number }) => string;
  previousLabel: string;
  nextLabel: string;
  onPageChange: (page: number) => void;
};

/** Pager driven by the `meta` returned from a paginated API list. */
export function ServerPagination({
  currentPage,
  lastPage,
  total,
  perPage,
  infoLabel,
  previousLabel,
  nextLabel,
  onPageChange,
}: ServerPaginationProps) {
  const from = total === 0 ? 0 : (currentPage - 1) * perPage + 1;
  const to = Math.min(currentPage * perPage, total);

  return (
    <div className="flex flex-col gap-3 border-t border-border bg-muted/40 px-5 py-4 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
      <span>{infoLabel({ from, to, total })}</span>

      {lastPage > 1 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="rounded-lg px-3 py-2 text-sm font-bold transition hover:bg-card disabled:cursor-not-allowed disabled:opacity-40"
          >
            {previousLabel}
          </button>

          <span
            className={cn("rounded-lg bg-primary px-3 py-2 text-sm font-bold text-primary-foreground")}
            aria-current="page"
          >
            {currentPage} / {lastPage}
          </span>

          <button
            type="button"
            disabled={currentPage >= lastPage}
            onClick={() => onPageChange(currentPage + 1)}
            className="rounded-lg px-3 py-2 text-sm font-bold transition hover:bg-card disabled:cursor-not-allowed disabled:opacity-40"
          >
            {nextLabel}
          </button>
        </div>
      )}
    </div>
  );
}
