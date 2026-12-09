"use client";

import { useTranslations } from "next-intl";
import { Edit2, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AdminAdmissionCycle } from "@/services/admin.service";
import type { AdmissionCycleStatus } from "../data/admission-cycles.data";

export type AdmissionCycleRow = {
  cycle: AdminAdmissionCycle;
  status: AdmissionCycleStatus;
  applicationsCount: number;
};

type Props = {
  rows: AdmissionCycleRow[];
  isLoading: boolean;
  onEdit: (cycle: AdminAdmissionCycle) => void;
  onDelete: (cycle: AdminAdmissionCycle) => void;
};

const statusClassName: Record<AdmissionCycleStatus, string> = {
  open: "bg-primary/10 text-primary",
  upcoming: "bg-secondary/10 text-secondary",
  closed: "bg-destructive/10 text-destructive",
  inactive: "bg-muted text-muted-foreground",
};

export function AdmissionCyclesTable({ rows, isLoading, onEdit, onDelete }: Props) {
  const t = useTranslations("admin.admissionCycles");

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-[0px_4px_20px_rgba(0,77,64,0.05)]">
      <div className="border-b border-border bg-muted px-5 py-4">
        <h2 className="text-xl font-bold text-primary">{t("cyclesList")}</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-start">
          <thead className="border-b border-border bg-card text-sm text-muted-foreground">
            <tr>
              <th className="px-5 py-4 text-start font-semibold">{t("cycleName")}</th>
              <th className="px-5 py-4 text-start font-semibold">{t("academicYear")}</th>
              <th className="px-5 py-4 text-start font-semibold">{t("semester")}</th>
              <th className="px-5 py-4 text-start font-semibold">{t("startsAt")}</th>
              <th className="px-5 py-4 text-start font-semibold">{t("endsAt")}</th>
              <th className="px-5 py-4 text-start font-semibold">{t("applications")}</th>
              <th className="px-5 py-4 text-start font-semibold">{t("statusLabel")}</th>
              <th className="w-[100px] px-5 py-4" />
            </tr>
          </thead>
          <tbody className="text-sm">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-border">
                  {Array.from({ length: 8 }).map((__, j) => (
                    <td key={j} className="px-5 py-4">
                      <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center text-muted-foreground">
                  {t("noResults")}
                </td>
              </tr>
            ) : (
              rows.map(({ cycle, status, applicationsCount }) => (
                <tr key={cycle.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-5 py-4 font-medium">
                    {cycle.name}
                    {cycle.name_ar ? (
                      <span className="block text-xs text-muted-foreground">{cycle.name_ar}</span>
                    ) : null}
                  </td>
                  <td className="px-5 py-4">{cycle.academic_year}</td>
                  <td className="px-5 py-4">{t(`semesters.${cycle.semester}`)}</td>
                  <td className="px-5 py-4">{cycle.starts_at}</td>
                  <td className="px-5 py-4">{cycle.ends_at}</td>
                  <td className="px-5 py-4">{applicationsCount}</td>
                  <td className="px-5 py-4">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        statusClassName[status]
                      )}
                    >
                      {t(`status.${status}`)}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEdit(cycle)}
                        aria-label={t("edit")}
                        className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-primary"
                      >
                        <Edit2 className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(cycle)}
                        aria-label={t("delete")}
                        className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
