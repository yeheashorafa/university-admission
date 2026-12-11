"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Swal from "sweetalert2";
import { updateSearchParams } from "@/lib/url-search-params";
import { AdminProgramsHeader } from "./components/admin-programs-header";
import { AdminProgramsStats } from "./components/admin-programs-stats";
import { AdminProgramsTable } from "./components/admin-programs-table";
import { AdminProgramFormModal } from "./components/admin-program-form-modal";
import {
  type AcademicBranch,
  type AdminProgram,
  type AdminProgramStatus,
} from "./data/admin-programs.data";
import { AdminProgramsFilterBar } from "./components/admin-programs-filter-bar";

import { useAdminFacultiesQuery } from "@/hooks/queries/use-admin-faculties-queries";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  useAdminProgramsQuery,
  useCreateAdminProgramMutation,
  useUpdateAdminProgramMutation,
  useDeleteAdminProgramMutation,
} from "@/hooks/queries/use-admin-programs-queries";
import { type AdminProgramPayload } from "@/services/admin-programs.service";
import { getApiErrorMessage } from "@/lib/api/api-error";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

const PAGE_SIZE = 20;

export function AdminProgramsPage() {

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const t = useTranslations("admin");

  const createProgramMutation = useCreateAdminProgramMutation();
  const updateProgramMutation = useUpdateAdminProgramMutation();
  const deleteProgramMutation = useDeleteAdminProgramMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode] = useState<"create" | "edit">("create");
  const [editingProgram, setEditingProgram] = useState<AdminProgram | null>(null);

  const search = searchParams.get("search") ?? "";
  const faculty = searchParams.get("faculty") ?? "";
  const status = searchParams.get("status") ?? "";
  const branch = searchParams.get("branch") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const debouncedSearch = useDebouncedValue(search.trim());

  const { data: apiPrograms, isPending, isError, refetch } = useAdminProgramsQuery({
    page,
    per_page: PAGE_SIZE,
    search: debouncedSearch || undefined,
    faculty_id: faculty || undefined,
    branch: branch || undefined,
    status: status || undefined,
  });
  const { data: facultyList } = useAdminFacultiesQuery();

  const programs: AdminProgram[] = useMemo(() => {
    const list = apiPrograms?.items ?? [];
    if (list.length === 0) return [];

    return list.map((item) => {
      const p = item as Record<string, unknown>;
      return {
        id: String(p.id),
        title: String(p.name_ar || p.name || p.title || t("states.programs.fallbackName")),
        faculty: String(
          p.faculty_name ||
            (p.faculty && typeof p.faculty === "object"
              ? (p.faculty as { name_ar?: string; name_en?: string }).name_ar ||
                (p.faculty as { name_en?: string }).name_en
              : p.faculty) ||
            t("states.programs.fallbackFaculty")
        ),
        degree: String(p.degree || "Bachelor"),
        duration: t("states.programs.durationYears", { years: Number(p.duration_years || 4) }),
        status: (p.is_active === false ? "inactive" : "active") as AdminProgramStatus,
        minimumRate: Number(p.minimum_average || p.min_rate || 70),
        capacity: Number(p.capacity || 100),
        applicationsCount: Number(p.applications_count || 0),
        acceptedCount: Number(p.accepted_count || 0),
        facultyId: p.faculty_id != null ? String(p.faculty_id) : undefined,
        branches: Array.isArray(p.branches)
          ? (p.branches.map((b) =>
              String((b as { id?: string | number }).id ?? b)
            ) as unknown as AcademicBranch[])
          : [],
      };
    });
  }, [apiPrograms, t]);

  const faculties = useMemo(() => {
    const list = Array.isArray(facultyList) ? facultyList : [];
    return list.map((item) => {
      const f = item as Record<string, unknown>;
      return {
        value: String(f.id),
        label: String(f.name_ar || f.name_en || f.name || f.id),
      };
    });
  }, [facultyList]);

  const meta = apiPrograms?.meta;
  const totalPrograms = meta?.total ?? programs.length;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const safePage = meta?.current_page ?? page;
  const perPage = meta?.per_page ?? PAGE_SIZE;
  const from = totalPrograms === 0 ? 0 : (safePage - 1) * perPage + 1;
  const to = Math.min(safePage * perPage, totalPrograms);
  const hasActiveFilters = Boolean(search || faculty || status || branch);

  function pushParams(updates: Record<string, string | number | null>) {
    const query = updateSearchParams(searchParams, updates);
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  function handleSearchChange(value: string) {
    pushParams({ search: value, page: 1 });
  }

  function handleFilterChange(key: string, value: string) {
    pushParams({ [key]: value === "all" ? "" : value, page: 1 });
  }

  function handleReset() {
    router.push(pathname);
  }

  function handlePageChange(nextPage: number) {
    pushParams({ page: nextPage });
  }

  function handleOpenCreate() {
    router.push(`${pathname}/create`);
  }

  function handleOpenEdit(program: AdminProgram) {
    router.push(`${pathname}/${encodeURIComponent(program.id)}/edit`);
  }

  async function handleSubmitProgram(program: AdminProgram) {
    const payload: AdminProgramPayload = {
      faculty_id: Number(program.facultyId),
      name_en: program.title,
      name_ar: program.title,
      minimum_average: program.minimumRate,
      is_active: program.status === "active",
    };

    try {
      if (modalMode === "create") {
        await createProgramMutation.mutateAsync(payload);
      } else if (program.id) {
        await updateProgramMutation.mutateAsync({ programId: program.id, payload });
      }
      setModalOpen(false);
      setEditingProgram(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function handleDeleteProgram(programId: string) {
    const result = await Swal.fire({
      title: t("programs.deleteConfirmTitle") ?? "Delete program?",
      text:
        t("programs.deleteConfirmDescription") ??
        "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("programs.delete") ?? "Delete",
      cancelButtonText: t("programs.cancel") ?? "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      await deleteProgramMutation.mutateAsync(programId);
      toast.success(t("programs.deletedSuccessfully") ?? "Program deleted.");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function handleToggleStatus(program: AdminProgram) {
    const nextActive = program.status === "inactive" || program.status === "closed";

    try {
      await updateProgramMutation.mutateAsync({
        programId: program.id,
        payload: {
          faculty_id:
            program.facultyId != null ? Number(program.facultyId) : undefined,
          name_en: program.title,
          name_ar: program.title,
          minimum_average: program.minimumRate,
          is_active: nextActive,
        },
      });
      toast.success(t("programs.statusUpdated") ?? "Program status updated.");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <>
      <div className="flex flex-col gap-8">
        <AdminProgramsHeader onAddProgram={handleOpenCreate} />

        {programs.length === 0 && !hasActiveFilters && apiPrograms ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card py-20 text-center">
            <p className="text-lg font-bold text-muted-foreground">
              {t("states.common.noDataFromServer")}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("states.common.noDataFromServerHint")}
            </p>
          </div>
        ) : (
          <>
            <AdminProgramsStats programs={programs} />

            <AdminProgramsFilterBar
              search={search}
              faculty={faculty}
              status={status}
              branch={branch}
              faculties={faculties}
              onSearchChange={handleSearchChange}
              onFilterChange={handleFilterChange}
              onReset={handleReset}
            />

            <AdminProgramsTable
              programs={programs}
              totalPrograms={totalPrograms}
              currentPage={safePage}
              totalPages={totalPages}
              from={from}
              to={to}
              onPageChange={handlePageChange}
              onEditProgram={handleOpenEdit}
              onDeleteProgram={handleDeleteProgram}
              onToggleStatus={handleToggleStatus}
              isLoading={isPending}
              isError={isError}
              onRetry={() => void refetch()}
            />
          </>
        )}
      </div>

      <AdminProgramFormModal
        open={modalOpen}
        mode={modalMode}
        program={editingProgram}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitProgram}
      />
    </>
  );
}
