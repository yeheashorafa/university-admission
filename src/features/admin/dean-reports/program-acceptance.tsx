"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import type { AcceptanceRateReport } from "@/services/admin-reports.service";
import { ChartCard } from "./charts";

/** How each program's decisions went. Programs without a decision are left out: they have no rate. */
export function ProgramAcceptance({ report }: { report: AcceptanceRateReport | null }) {
  const t = useTranslations("admin.deanReports.academics");
  const locale = useLocale();
  const format = useFormatter();
  const rows = report?.rows.filter((row) => row.accepted + row.rejected > 0) ?? [];

  return (
    <ChartCard title={t("acceptanceTitle")} description={t("acceptanceDescription")}>
      {!report ? (
        <p role="alert" className="px-5 py-8 text-center text-sm font-bold text-destructive">{t("acceptanceError")}</p>
      ) : rows.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t("acceptanceEmpty")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                {["program", "accepted", "rejected", "rate"].map((heading) => (
                  <th key={heading} className="px-3 py-3 text-start font-semibold first:ps-5 last:pe-5">{t(heading)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular-nums">
              {rows.map((row) => (
                <tr key={row.label}>
                  <td className="px-3 py-2.5 ps-5 text-foreground">{(locale === "ar" && row.label_ar) || row.label}</td>
                  <td className="px-3 py-2.5">{row.accepted}</td>
                  <td className="px-3 py-2.5">{row.rejected}</td>
                  <td className="px-3 py-2.5 pe-5 font-semibold text-foreground">
                    {format.number(row.accepted / (row.accepted + row.rejected), { style: "percent", maximumFractionDigits: 1 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ChartCard>
  );
}
