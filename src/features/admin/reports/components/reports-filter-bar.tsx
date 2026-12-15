"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Filter } from "lucide-react";
import { AdminCustomSelect } from "@/components/ui/admin-custom-select";

export function ReportsFilterBar({ onApply }: { onApply?: () => void }) {
  const t = useTranslations("admin");

  const [cycle, setCycle] = useState("all");
  const [faculty, setFaculty] = useState("all");

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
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

        <button
          type="button"
          onClick={() => onApply?.()}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-muted px-5 text-sm font-bold text-foreground transition hover:bg-muted/70 lg:col-span-2"
        >
          <Filter className="size-5" />
          {t("reports.applyFilters")}
        </button>
      </div>
    </section>
  );
}
