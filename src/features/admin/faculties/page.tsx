"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Swal from "sweetalert2";
import { AdminLayout } from "@/components/layouts/admin-layout";
import { routes } from "@/constants/routes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { updateSearchParams } from "@/lib/url-search-params";
import { FacultiesHeader } from "./components/faculties-header";
import { FacultiesStats } from "./components/faculties-stats";
import { FacultiesTable } from "./components/faculties-table";
import { FacultyFormModal } from "./components/faculty-form-modal";
import type { Faculty, FacultyFormValues } from "./data/faculties.data";
import { FacultiesFilterBar } from "./components/faculties-filter-bar";
import {
  useAdminFacultiesPageQuery,
  useCreateAdminFacultyMutation,
  useUpdateAdminFacultyMutation,
  useDeleteAdminFacultyMutation,
} from "@/hooks/queries";
import { getApiErrorMessage } from "@/lib/api/api-error";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

const PAGE_SIZE = 20;

export function FacultiesPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations("admin");

  const createMutation = useCreateAdminFacultyMutation();
  const updateMutation = useUpdateAdminFacultyMutation();
  const deleteMutation = useDeleteAdminFacultyMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingFaculty, setEditingFaculty] = useState<Faculty | null>(null);

  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const debouncedSearch = useDebouncedValue(search.trim());

  const { data: apiFaculties } = useAdminFacultiesPageQuery({
    page,
    per_page: PAGE_SIZE,
    search: debouncedSearch || undefined,
    status: status || undefined,
  });

  const faculties: Faculty[] = useMemo(() => {
    const list = apiFaculties?.items ?? [];
    return list.map((item) => {
      const f = item as Record<string, unknown>;
      return {
        id: String(f.id),
        name_en: String(f.name_en || f.name || ""),
        name_ar: String(f.name_ar || f.name || ""),
        description_en: (f.description_en as string | undefined) ?? undefined,
        description_ar: (f.description_ar as string | undefined) ?? undefined,
        is_active: f.is_active !== false,
      };
    });
  }, [apiFaculties]);

  const meta = apiFaculties?.meta;
  const totalFaculties = meta?.total ?? faculties.length;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const safePage = meta?.current_page ?? page;
  const perPage = meta?.per_page ?? PAGE_SIZE;
  const from = totalFaculties === 0 ? 0 : (safePage - 1) * perPage + 1;
  const to = Math.min(safePage * perPage, totalFaculties);
  const hasActiveFilters = Boolean(search || status);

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
    setModalMode("create");
    setEditingFaculty(null);
    setModalOpen(true);
  }

  function handleOpenEdit(faculty: Faculty) {
    setModalMode("edit");
    setEditingFaculty(faculty);
    setModalOpen(true);
  }

  async function handleSubmitFaculty(values: FacultyFormValues) {
    const payload = {
      name_en: values.name_en,
      name_ar: values.name_ar,
      description_en: values.description_en,
      description_ar: values.description_ar,
      is_active: values.is_active,
    };

    try {
      if (modalMode === "create") {
        await createMutation.mutateAsync(payload);
        toast.success(t("faculties.createdSuccessfully"));
      } else if (values.id) {
        await updateMutation.mutateAsync({
          facultyId: values.id,
          payload,
        });
        toast.success(t("faculties.updatedSuccessfully"));
      }
      setModalOpen(false);
      setEditingFaculty(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function handleDeleteFaculty(facultyId: string | number) {
    const result = await Swal.fire({
      title: t("faculties.deleteConfirmTitle"),
      text: t("faculties.deleteConfirmDescription"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("faculties.delete"),
      cancelButtonText: t("faculties.cancel"),
    });

    if (!result.isConfirmed) return;

    try {
      await deleteMutation.mutateAsync(facultyId);
      toast.success(t("faculties.deletedSuccessfully"));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function handleToggleStatus(faculty: Faculty) {
    const nextActive = !faculty.is_active;

    try {
      await updateMutation.mutateAsync({
        facultyId: faculty.id,
        payload: {
          name_en: faculty.name_en,
          name_ar: faculty.name_ar,
          description_en: faculty.description_en,
          description_ar: faculty.description_ar,
          is_active: nextActive,
        },
      });
      toast.success(t("faculties.statusUpdated"));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <AdminLayout activePath={routes.adminFaculties}>
      <div className="flex flex-col gap-8">
        <FacultiesHeader onAddFaculty={handleOpenCreate} />

        {faculties.length === 0 && !hasActiveFilters && apiFaculties ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card py-20 text-center">
            <p className="text-lg font-bold text-muted-foreground">
              لا توجد بيانات من الخادم حالياً
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              No data is currently available from the server.
            </p>
          </div>
        ) : (
          <>
            <FacultiesStats faculties={faculties} />

            <FacultiesFilterBar
              search={search}
              status={status}
              onSearchChange={handleSearchChange}
              onFilterChange={handleFilterChange}
              onReset={handleReset}
            />

            <FacultiesTable
              faculties={faculties}
              totalFaculties={totalFaculties}
              currentPage={safePage}
              totalPages={totalPages}
              from={from}
              to={to}
              onPageChange={handlePageChange}
              onEditFaculty={handleOpenEdit}
              onDeleteFaculty={handleDeleteFaculty}
              onToggleStatus={handleToggleStatus}
            />
          </>
        )}
      </div>

      <FacultyFormModal
        open={modalOpen}
        mode={modalMode}
        faculty={editingFaculty}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitFaculty}
      />
    </AdminLayout>
  );
}
