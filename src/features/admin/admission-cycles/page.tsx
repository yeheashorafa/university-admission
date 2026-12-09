"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { AdminLayout } from "@/components/layouts/admin-layout";
import { routes } from "@/constants/routes";
import { useAdminAdmissionCyclesQuery } from "@/hooks/queries/use-admin-queries";
import type { AdminAdmissionCycle } from "@/services/admin.service";
import { AdmissionCyclesHeader } from "./components/admission-cycles-header";
import { AdmissionCyclesStats } from "./components/admission-cycles-stats";
import {
  AdmissionCyclesTable,
  type AdmissionCycleRow,
} from "./components/admission-cycles-table";
import { AdmissionCycleFormModal } from "./components/admission-cycle-form-modal";
import { AdmissionCycleDeleteConfirm } from "./components/admission-cycle-delete-confirm";
import {
  getAdmissionCycleStatus,
  semesterValues,
  type AdmissionCycleStatus,
} from "./data/admission-cycles.data";

export function AdminAdmissionCyclesPage() {
  const t = useTranslations("admin.admissionCycles");
  const { data, isLoading } = useAdminAdmissionCyclesQuery();

  const [search, setSearch] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedCycle, setSelectedCycle] = useState<AdminAdmissionCycle | null>(null);
  const [cycleToDelete, setCycleToDelete] = useState<AdminAdmissionCycle | null>(null);

  const rows: AdmissionCycleRow[] = useMemo(() => {
    const list = (Array.isArray(data) ? data : []) as AdminAdmissionCycle[];
    return list.map((cycle) => ({
      cycle,
      status: getAdmissionCycleStatus(cycle),
      applicationsCount: Number(cycle.applications_count ?? 0),
    }));
  }, [data]);

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter(({ cycle, status }) => {
      if (semesterFilter && cycle.semester !== semesterFilter) return false;
      if (statusFilter && status !== statusFilter) return false;
      if (!term) return true;
      return [cycle.name, cycle.name_ar, cycle.academic_year, cycle.academic_year_ar]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [rows, search, semesterFilter, statusFilter]);

  const statuses: AdmissionCycleStatus[] = ["open", "upcoming", "closed", "inactive"];
  const controlClass =
    "h-10 rounded-lg border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary";

  return (
    <AdminLayout activePath={routes.adminAdmissionCycles}>
      <div className="flex flex-col gap-8">
        <AdmissionCyclesHeader
          onCreateCycle={() => {
            setSelectedCycle(null);
            setIsFormOpen(true);
          }}
        />

        <AdmissionCyclesStats rows={rows} />

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("searchPlaceholder")}
              className={`${controlClass} w-full ps-9`}
            />
          </div>
          <select
            value={semesterFilter}
            onChange={(event) => setSemesterFilter(event.target.value)}
            className={controlClass}
            aria-label={t("semester")}
          >
            <option value="">{t("allSemesters")}</option>
            {semesterValues.map((value) => (
              <option key={value} value={value}>
                {t(`semesters.${value}`)}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className={controlClass}
            aria-label={t("statusLabel")}
          >
            <option value="">{t("allStatuses")}</option>
            {statuses.map((value) => (
              <option key={value} value={value}>
                {t(`status.${value}`)}
              </option>
            ))}
          </select>
        </div>

        <AdmissionCyclesTable
          rows={filteredRows}
          isLoading={isLoading}
          onEdit={(cycle) => {
            setSelectedCycle(cycle);
            setIsFormOpen(true);
          }}
          onDelete={setCycleToDelete}
        />
      </div>

      <AdmissionCycleFormModal
        isOpen={isFormOpen}
        cycle={selectedCycle}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedCycle(null);
        }}
      />

      <AdmissionCycleDeleteConfirm
        isOpen={!!cycleToDelete}
        cycle={cycleToDelete}
        onClose={() => setCycleToDelete(null)}
      />
    </AdminLayout>
  );
}
