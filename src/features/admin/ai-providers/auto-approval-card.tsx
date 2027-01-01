"use client";

import { useTranslations } from "next-intl";
import Swal from "sweetalert2";
import type { AutoApprovalBlocker } from "@/services/admin-ai-providers.service";
import { useMoveAiQueueMutation, useSetAiAutoApprovalMutation } from "@/hooks/queries/use-admin-ai-providers-queries";

export function AiAutoApprovalCard({ enabled, blockers = [] }: { enabled: boolean; blockers?: AutoApprovalBlocker[] }) {
  const t = useTranslations("adminAiProviders.autoApproval");
  const toggle = useSetAiAutoApprovalMutation();
  const move = useMoveAiQueueMutation();

  const warnings = blockers.map((code) => t(`blockers.${code}`));

  async function handleToggle() {
    if (!enabled && warnings.length > 0) {
      const res = await Swal.fire({
        title: t("blockers.title"),
        text: warnings.join("\n"),
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: t("blockers.enableConfirm"),
        cancelButtonText: t("cancel"),
      });
      if (!res.isConfirmed) return;
    }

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
      {warnings.length > 0 && (
        <div role="alert" className="w-full rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-foreground">
          <p className="font-bold">{t("blockers.title")}</p>
          <ul className="mt-1 list-disc ps-5">
            {warnings.map((text) => <li key={text}>{text}</li>)}
          </ul>
        </div>
      )}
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
