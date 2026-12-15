"use client";

import { Modal } from "@/components/ui/modal";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { X } from "lucide-react";
import { extractApiError } from "@/lib/api/api-error";
import { useDeleteAdmissionCycleMutation } from "@/hooks/queries/use-admin-queries";
import type { AdminAdmissionCycle } from "@/services/admin.service";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  cycle: AdminAdmissionCycle | null;
};

export function AdmissionCycleDeleteConfirm({ isOpen, onClose, cycle }: Props) {
  const t = useTranslations("admin.admissionCycles");
  const deleteMutation = useDeleteAdmissionCycleMutation();

  if (!isOpen) return null;

  const handleDelete = () => {
    if (!cycle) return;

    deleteMutation.mutate(cycle.id, {
      onSuccess: () => {
        toast.success(t("deletedSuccessfully"));
        onClose();
      },
      onError: (error) => {
        const apiError = extractApiError(error);
        toast.error(apiError.status === 409 ? t("deleteBlocked") : apiError.message || t("deleteFailed"));
        onClose();
      },
    });
  };

  return (
    <Modal onClose={onClose} overlayClassName="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 sm:p-0" className="w-full max-w-[425px] overflow-hidden rounded-xl bg-card shadow-2xl">
        <header className="flex items-center justify-between border-b border-border p-5">
          <h2 className="text-xl font-bold text-destructive">{t("deleteConfirmTitle")}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("cancel")}
            className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="p-5">
          <p className="text-sm text-muted-foreground">
            {t("deleteConfirmDescription", { name: cycle?.name ?? "" })}
          </p>
        </div>

        <div className="flex justify-end gap-3 border-t border-border p-5">
          <button
            type="button"
            onClick={onClose}
            disabled={deleteMutation.isPending}
            className="h-11 rounded-lg border border-border px-5 text-sm font-bold text-foreground transition hover:bg-muted disabled:opacity-50"
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="h-11 rounded-lg bg-destructive px-5 text-sm font-bold text-destructive-foreground transition hover:bg-destructive/90 disabled:opacity-50"
          >
            {deleteMutation.isPending ? "..." : t("delete")}
          </button>
        </div>
    </Modal>
  );
}
