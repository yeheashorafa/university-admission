"use client";

import { useState } from "react";
import { AdminBranchesHeader } from "./components/admin-branches-header";
import { AdminBranchesTable } from "./components/admin-branches-table";
import { AdminBranchFormModal } from "./components/admin-branch-form-modal";
import { AdminBranchDeleteConfirm } from "./components/admin-branch-delete-confirm";
import { useAdminBranchesPageQuery } from "@/hooks/queries/use-admin-branches-queries";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ServerPagination } from "@/components/admin/server-pagination";
import { useTranslations } from "next-intl";
import type { AdminBranch } from "@/services/admin-branches.service";
import { AdminLayout } from "@/components/layouts/admin-layout";
import { routes } from "@/constants/routes";

export function AdminBranchesPage() {
  const t = useTranslations("admin.branches");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(searchQuery.trim());
  const { data, isLoading } = useAdminBranchesPageQuery({
    page,
    per_page: 20,
    search: debouncedSearch || undefined,
  });
  const branches = data?.items ?? [];
  const meta = data?.meta;

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<AdminBranch | null>(null);
  const [branchToDelete, setBranchToDelete] = useState<AdminBranch | null>(null);

  return (
    <AdminLayout activePath={routes.adminBranches}>
      <div className="space-y-6">
      <AdminBranchesHeader
        searchQuery={searchQuery}
        onSearchChange={(value) => {
          setSearchQuery(value);
          setPage(1);
        }}
        onAddClick={() => {
          setSelectedBranch(null);
          setIsFormOpen(true);
        }}
      />
      
      <AdminBranchesTable
        branches={branches}
        isLoading={isLoading}
        onEdit={(branch) => {
          setSelectedBranch(branch);
          setIsFormOpen(true);
        }}
        onDelete={(branch) => setBranchToDelete(branch)}
      />

      {meta && (
        <ServerPagination
          currentPage={meta.current_page}
          lastPage={meta.last_page}
          total={meta.total}
          perPage={meta.per_page}
          infoLabel={(range) => t("paginationInfo", range)}
          previousLabel={t("previous")}
          nextLabel={t("next")}
          onPageChange={setPage}
        />
      )}

      <AdminBranchFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedBranch(null);
        }}
        branch={selectedBranch}
      />

      <AdminBranchDeleteConfirm
        isOpen={!!branchToDelete}
        onClose={() => setBranchToDelete(null)}
        branch={branchToDelete}
      />
    </div>
    </AdminLayout>
  );
}
