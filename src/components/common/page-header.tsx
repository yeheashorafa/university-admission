import type { ReactNode } from "react";

/** The title block of a staff page: what the page is, one sentence about it, and its main actions. */
export function PageHeader({
  title,
  description,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** Actions or a short status, shown at the end of the title line. */
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-col justify-between gap-4 border-b border-border pb-5 lg:flex-row lg:items-end">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-foreground md:text-3xl">{title}</h1>
        {description ? (
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-3">{children}</div> : null}
    </header>
  );
}
