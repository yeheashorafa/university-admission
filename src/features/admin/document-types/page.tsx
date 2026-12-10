"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Swal from "sweetalert2";
import { AdminLayout } from "@/components/layouts/admin-layout";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/constants/routes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { updateSearchParams } from "@/lib/url-search-params";
import { DocumentTypesHeader } from "./components/document-types-header";
import { DocumentTypesStats } from "./components/document-types-stats";
import { DocumentTypesTable } from "./components/document-types-table";
import { DocumentTypeFormModal } from "./components/document-type-form-modal";
import type {
  DocumentType,
  DocumentTypeFormValues,
} from "./data/document-types.data";
import { DocumentTypesFilterBar } from "./components/document-types-filter-bar";
import {
  useAdminDocumentTypesQuery,
  useCreateAdminDocumentTypeMutation,
  useUpdateAdminDocumentTypeMutation,
  useDeleteAdminDocumentTypeMutation,
} from "@/hooks/queries";
import { getApiErrorMessage } from "@/lib/api/api-error";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

const PAGE_SIZE = 20;

export function DocumentTypesPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations("admin");
  const tCommon = useTranslations("common");

  const createMutation = useCreateAdminDocumentTypeMutation();
  const updateMutation = useUpdateAdminDocumentTypeMutation();
  const deleteMutation = useDeleteAdminDocumentTypeMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingDocumentType, setEditingDocumentType] =
    useState<DocumentType | null>(null);

  const search = searchParams.get("search") ?? "";
  const required = searchParams.get("required") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const debouncedSearch = useDebouncedValue(search.trim());

  const { data: apiDocumentTypes, isPending, isError, isFetching, refetch } =
    useAdminDocumentTypesQuery({
      page,
      per_page: PAGE_SIZE,
      search: debouncedSearch || undefined,
      required: required || undefined,
    });

  const documentTypes: DocumentType[] = useMemo(() => {
    const list = apiDocumentTypes?.items ?? [];
    return list.map((item) => {
      const d = item as Record<string, unknown>;
      return {
        id: String(d.id),
        name: String(d.name || ""),
        display_name_en: String(d.display_name_en || ""),
        display_name_ar: String(d.display_name_ar || ""),
        description: d.description ? String(d.description) : undefined,
        is_required: Boolean(d.is_required),
      };
    });
  }, [apiDocumentTypes]);

  const meta = apiDocumentTypes?.meta;
  const totalDocumentTypes = meta?.total ?? documentTypes.length;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const safePage = meta?.current_page ?? page;
  const perPage = meta?.per_page ?? PAGE_SIZE;
  const from = totalDocumentTypes === 0 ? 0 : (safePage - 1) * perPage + 1;
  const to = Math.min(safePage * perPage, totalDocumentTypes);
  const hasActiveFilters = Boolean(search || required);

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
    setEditingDocumentType(null);
    setModalOpen(true);
  }

  function handleOpenEdit(documentType: DocumentType) {
    setModalMode("edit");
    setEditingDocumentType(documentType);
    setModalOpen(true);
  }

  async function handleSubmitDocumentType(values: DocumentTypeFormValues) {
    const payload = {
      name: values.name,
      display_name_en: values.display_name_en,
      display_name_ar: values.display_name_ar,
      description: values.description,
      is_required: values.is_required,
    };

    try {
      if (modalMode === "create") {
        await createMutation.mutateAsync(payload);
        toast.success(t("documentTypes.createdSuccessfully"));
      } else if (values.id) {
        await updateMutation.mutateAsync({
          documentTypeId: values.id,
          payload,
        });
        toast.success(t("documentTypes.updatedSuccessfully"));
      }
      setModalOpen(false);
      setEditingDocumentType(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function handleDeleteDocumentType(documentTypeId: string | number) {
    const result = await Swal.fire({
      title: t("documentTypes.deleteConfirmTitle"),
      text: t("documentTypes.deleteConfirmDescription"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("documentTypes.delete"),
      cancelButtonText: t("documentTypes.cancel"),
    });

    if (!result.isConfirmed) return;

    try {
      await deleteMutation.mutateAsync(documentTypeId);
      toast.success(t("documentTypes.deletedSuccessfully"));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <AdminLayout activePath={routes.adminDocumentTypes}>
      <div className="flex flex-col gap-8">
        <DocumentTypesHeader onAddDocumentType={handleOpenCreate} />

        {isPending ? (
          <div role="status" aria-label={tCommon("loadingData")}>
            <Skeleton className="h-56 w-full" />
          </div>
        ) : isError ? (
          <div role="alert" className="space-y-3 rounded-2xl border border-border bg-card p-6 text-center">
            <p>{t("documentTypes.loadError")}</p>
            <button
              type="button"
              disabled={isFetching}
              onClick={() => void refetch()}
              className="rounded-lg border border-border px-4 py-2 font-semibold hover:bg-muted disabled:opacity-50"
            >
              {t("documentTypes.retry")}
            </button>
          </div>
        ) : documentTypes.length === 0 && !hasActiveFilters ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card py-20 text-center">
            <p className="text-lg font-bold text-muted-foreground">
              {t("documentTypes.noResultsTitle")}
            </p>
          </div>
        ) : (
          <>
            <DocumentTypesStats documentTypes={documentTypes} />

            <DocumentTypesFilterBar
              search={search}
              required={required}
              onSearchChange={handleSearchChange}
              onFilterChange={handleFilterChange}
              onReset={handleReset}
            />

            <DocumentTypesTable
              documentTypes={documentTypes}
              totalDocumentTypes={totalDocumentTypes}
              currentPage={safePage}
              totalPages={totalPages}
              from={from}
              to={to}
              onPageChange={handlePageChange}
              onEditDocumentType={handleOpenEdit}
              onDeleteDocumentType={handleDeleteDocumentType}
            />
          </>
        )}
      </div>

      <DocumentTypeFormModal
        open={modalOpen}
        mode={modalMode}
        documentType={editingDocumentType}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitDocumentType}
      />
    </AdminLayout>
  );
}
