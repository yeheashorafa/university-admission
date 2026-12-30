"use client";

import { PageHeader } from "@/components/common/page-header";
import { useTranslations } from "next-intl";
import { Plus, Search } from "lucide-react";

type Props = {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onAddClick: () => void;
};

export function AdminBranchesHeader({ searchQuery, onSearchChange, onAddClick }: Props) {
  const t = useTranslations("admin.branches");

  return (
    <PageHeader title={t("managementTitle")} description={t("managementDescription")}>
      <div className="relative w-full sm:w-[250px]">
        <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t("searchPlaceholder")}
          className="h-11 w-full rounded-lg border border-border bg-background px-9 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      <button
        type="button"
        onClick={onAddClick}
        className="flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
      >
        <Plus className="size-4" />
        {t("add")}
      </button>
    </PageHeader>
  );
}
