"use client";

import { useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { CalendarDays, Filter } from "lucide-react";
import { AdminCustomSelect } from "@/components/ui/admin-custom-select";
/** True when both dates are set and the end is before the start. Date inputs give YYYY-MM-DD, so strings order correctly. */
export function isInvertedDateRange(from?: string, to?: string) {
  return Boolean(from && to && to < from);
}

export function ReportsFilterBar({
  onApply,
  initialRange,
  dateOnly = false,
}: {
  onApply?: (range: { from?: string; to?: string }) => void;
  initialRange?: { from?: string; to?: string };
  /** Hides the cycle and faculty selects, which the report endpoints cannot filter by. */
  dateOnly?: boolean;
}) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const format = useFormatter();
  // The native date input follows the browser's settings, so the date is also written out in the page's language.
  const dateCaption = (value: string) =>
    value
      ? format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "long", timeZone: "UTC" })
      : t("reports.dateFormat");

  const [cycle, setCycle] = useState("all");
  const [faculty, setFaculty] = useState("all");
  const [fromDate, setFromDate] = useState(initialRange?.from ?? "");
  const [toDate, setToDate] = useState(initialRange?.to ?? "");
  const [rangeError, setRangeError] = useState(false);

  function handleApply() {
    if (isInvertedDateRange(fromDate, toDate)) {
      setRangeError(true);
      return;
    }
    setRangeError(false);
    onApply?.({
      from: fromDate ? fromDate : undefined,
      to: toDate ? toDate : undefined,
    });
  }

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
        {!dateOnly && (
          <>
          <div className="lg:col-span-3">
            <AdminCustomSelect
              id="cycle"
              label={t("reports.admissionCycle")}
              value={cycle}
              onChange={setCycle}
              options={[
                {
                  label: t("reports.allCycles"),
                  value: "all",
                },
                {
                  label: "Fall 2026",
                  value: "fall-2026",
                },
                {
                  label: "Spring 2027",
                  value: "spring-2027",
                },
                {
                  label: "Fall 2025",
                  value: "fall-2025",
                },
              ]}
            />
          </div>

          <div className="lg:col-span-3">
            <AdminCustomSelect
              id="faculty"
              label={t("reports.faculty")}
              value={faculty}
              onChange={setFaculty}
              options={[
                {
                  label: t("reports.allFaculties"),
                  value: "all",
                },
                {
                  label: t("reports.faculties.informationTechnology"),
                  value: "it",
                },
                {
                  label: t("reports.faculties.medicine"),
                  value: "medicine",
                },
                {
                  label: t("reports.faculties.engineering"),
                  value: "engineering",
                },
                {
                  label: t("reports.faculties.commerce"),
                  value: "commerce",
                },
                {
                  label: t("reports.faculties.arts"),
                  value: "arts",
                },
              ]}
            />
          </div>
          </>
        )}

        <div className={dateOnly ? "lg:col-span-5" : "lg:col-span-2"}>
          <label
            htmlFor="from-date"
            className="mb-2 block text-sm font-medium text-muted-foreground"
          >
            {t("reports.from")}
          </label>

          <div className="relative">
            <CalendarDays className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />

            <input
              id="from-date"
              type="date"
              lang={locale}
              value={fromDate}
              onChange={(event) => {
                setFromDate(event.target.value);
                setRangeError(false);
              }}
              className="h-12 w-full rounded-xl border border-border bg-card px-4 ps-10 text-sm font-semibold text-foreground outline-none transition hover:border-primary/50 hover:bg-muted/40 focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{dateCaption(fromDate)}</p>
        </div>

        <div className={dateOnly ? "lg:col-span-5" : "lg:col-span-2"}>
          <label
            htmlFor="to-date"
            className="mb-2 block text-sm font-medium text-muted-foreground"
          >
            {t("reports.to")}
          </label>

          <div className="relative">
            <CalendarDays className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />

            <input
              id="to-date"
              type="date"
              lang={locale}
              value={toDate}
              min={fromDate || undefined}
              aria-invalid={rangeError || undefined}
              aria-describedby={rangeError ? "to-date-error" : undefined}
              onChange={(event) => {
                setToDate(event.target.value);
                setRangeError(false);
              }}
              className="h-12 w-full rounded-xl border border-border bg-card px-4 ps-10 text-sm font-semibold text-foreground outline-none transition hover:border-primary/50 hover:bg-muted/40 focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{dateCaption(toDate)}</p>

          {rangeError && (
            <p id="to-date-error" role="alert" className="mt-2 text-xs font-semibold text-destructive">
              {t("states.reportsInvalidRange")}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleApply}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-muted px-5 text-sm font-bold text-foreground transition hover:bg-muted/70 lg:col-span-2"
        >
          <Filter className="size-5" />
          {t("reports.applyFilters")}
        </button>
      </div>
    </section>
  );
}
