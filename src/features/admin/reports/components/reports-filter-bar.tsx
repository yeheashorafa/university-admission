"use client";

import { useLocale, useTranslations } from "next-intl";
import { useAdminAdmissionCyclesQuery } from "@/hooks/queries/use-admin-queries";
import { useAdminFacultiesQuery } from "@/hooks/queries/use-admin-faculties-queries";
import type { AdminFaculty } from "@/services/admin.service";
import { AdminCustomSelect } from "@/components/ui/admin-custom-select";

type CycleRecord = { id: number | string; name?: string; name_ar?: string | null };

/** The cycle's name in the given locale, falling back to the other language. */
export function cycleDisplayName(cycle: CycleRecord, locale: string): string {
  const name = locale === "ar" ? cycle.name_ar || cycle.name : cycle.name || cycle.name_ar;
  return name || `#${cycle.id}`;
}

/** The faculty's name in the given locale, falling back to the other language. */
export function facultyDisplayName(faculty: AdminFaculty, locale: string): string {
  const name = locale === "ar"
    ? faculty.name_ar || faculty.name || faculty.name_en
    : faculty.name_en || faculty.name || faculty.name_ar;
  return name || `#${faculty.id}`;
}

export function ReportsFilterBar({
  cycleId = "all",
  onCycleChange,
  facultyId = "all",
  onFacultyChange,
}: {
  /** "all" means no cycle filter; otherwise the admission cycle id. */
  cycleId?: string;
  onCycleChange?: (cycleId: string) => void;
  /** "all" means no faculty filter; otherwise the faculty id. */
  facultyId?: string;
  onFacultyChange?: (facultyId: string) => void;
}) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const { data: cycles } = useAdminAdmissionCyclesQuery();

  const { data: faculties } = useAdminFacultiesQuery();

  const cycleOptions = [
    { label: t("reports.allCycles"), value: "all" },
    ...((Array.isArray(cycles) ? cycles : []) as CycleRecord[]).map((cycle) => ({
      label: cycleDisplayName(cycle, locale),
      value: String(cycle.id),
    })),
  ];

  const facultyOptions = [
    { label: t("reports.allFaculties"), value: "all" },
    ...(faculties ?? []).map((faculty) => ({
      label: facultyDisplayName(faculty, locale),
      value: String(faculty.id),
    })),
  ];

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-3">
          <AdminCustomSelect
            id="cycle"
            label={t("reports.admissionCycle")}
            value={cycleId}
            onChange={(value) => onCycleChange?.(value)}
            options={cycleOptions}
          />
        </div>

        <div className="lg:col-span-3">
          <AdminCustomSelect
            id="faculty"
            label={t("reports.faculty")}
            value={facultyId}
            onChange={(value) => onFacultyChange?.(value)}
            options={facultyOptions}
          />
        </div>
      </div>
    </section>
  );
}
