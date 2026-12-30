"use client";

import { useTranslations } from "next-intl";
import Swal from "sweetalert2";
import { useMoveAiQueueMutation, useSetAiAutoApprovalMutation } from "@/hooks/queries/use-admin-ai-providers-queries";

export function AiAutoApprovalCard({ enabled }: { enabled: boolean }) {
  const t = useTranslations("adminAiProviders.autoApproval");
  const toggle = useSetAiAutoApprovalMutation();
  const move = useMoveAiQueueMutation();

  async function handleToggle() {
    try {
      await toggle.mutateAsync(!enabled);
    } catch {
      await Swal.fire({ text: t("error"), icon: "error" });
    }
  }

  async function handleMoveQueue() {
    const res = await Swal.fire({
      title: t("moveConfirmTitle"),
      text: t("moveConfirmText"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("moveConfirm"),
      cancelButtonText: t("cancel"),
    });
    if (!res.isConfirmed) return;

    try {
      const moved = await move.mutateAsync();
      await Swal.fire({ text: t("moved", { count: moved }), icon: "success" });
    } catch {
      await Swal.fire({ text: t("error"), icon: "error" });
    }
  }

  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5">
      <label className="flex items-start gap-3">
        <input type="checkbox" role="switch" checked={enabled} disabled={toggle.isPending} onChange={handleToggle} className="mt-1 size-5 accent-primary" />
        <span>
          <span className="block text-sm font-bold">{t("label")}</span>
          <span className="block text-sm text-muted-foreground">{t("description")}</span>
        </span>
      </label>
      <button type="button" disabled={move.isPending} onClick={handleMoveQueue} className="rounded-lg border border-border px-4 py-2 text-sm font-semibold disabled:opacity-50">
        {t("moveQueue")}
      </button>
    </section>
  );
}
