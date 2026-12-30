"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { routes, withLocale } from "@/constants/routes";
import type { DeanReportsData } from "@/hooks/queries/use-dean-reports-queries";
import type { ReportLabelCount } from "@/services/admin-reports.service";
import { BarList, ChartCard } from "./charts";
import { OutcomeBar } from "./outcome-bar";

const TOP = 5;

/** The rest of the picture under the headline figures, from the reports the page already loads. */
export function OverviewDetails({ reports }: { reports: DeanReportsData }) {
  const t = useTranslations("admin.deanReports.overview");
  const locale = useLocale();

  const card = (title: string, rows: ReportLabelCount[] | null, limit?: number) => (
    <ChartCard title={title}>
      {!rows ? (
        <p role="alert" className="px-5 py-8 text-center text-sm font-bold text-destructive">{t("loadFailed")}</p>
      ) : rows.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t("noData")}</p>
      ) : (
        <BarList
          data={[...rows]
            .sort((a, b) => b.count - a.count)
            .slice(0, limit)
            .map((row) => ({
              key: row.label,
              label: (locale === "ar" && row.label_ar) || row.label,
              value: row.count,
              text: String(row.count),
            }))}
        />
      )}
      <Link
        href={withLocale(locale, routes.adminDeanReportsAcademics)}
        className="block px-5 pb-4 text-sm font-semibold text-accent-foreground underline underline-offset-4"
      >
        {t("allDetails")}
      </Link>
    </ChartCard>
  );

  return (
    <>
      {reports.byStatus?.length ? (
        <div className="rounded-xl border border-border bg-card p-5">
          <OutcomeBar rows={reports.byStatus} />
        </div>
      ) : null}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        {card(t("faculties"), reports.byFaculty)}
        {card(t("topPrograms"), reports.byProgram, TOP)}
      </div>
    </>
  );
}
