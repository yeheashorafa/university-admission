"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeftRight, Loader2 } from "lucide-react";
import Swal from "sweetalert2";
import { userRoles } from "@/constants/roles";
import { queryKeys } from "@/constants/query-keys";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import { useAllPublicProgramsQuery } from "@/hooks/queries/use-public-catalog-queries";
import { changeApplicationProgramByAdmin } from "@/services/admin.service";
import { extractApiError } from "@/lib/api/api-error";
import { localizedValue } from "@/lib/locale";
import { localizeEligibilityMessage } from "../utils/eligibility-message";

const CHANGE_REASON_MAX_LENGTH = 1000;

// Rejected and cancelled applications are final; the backend refuses a change there.
const PROGRAM_CHANGE_STATUSES = new Set([
  "draft",
  "submitted",
  "under_review",
  "returned_for_revision",
  "forwarded_to_department_head",
  "accepted",
]);

type ApplicationChangeProgramProps = {
  applicationId: string | number;
  status: string;
};

/**
 * Validation failures (e.g. the student is not eligible for the chosen program) come
 * back as field errors without a reason_code, so surface the first field message.
 */
function getChangeFailureMessage(error: unknown, t: Parameters<typeof localizeEligibilityMessage>[1]): string {
  const apiError = extractApiError(error);
  if (!apiError.reasonCode) {
    const fieldMessage = Object.values(apiError.errors ?? {}).flat()[0];
    if (fieldMessage) return localizeEligibilityMessage(fieldMessage, t);
  }
  return apiError.message;
}

export function ApplicationChangeProgram({ applicationId, status }: ApplicationChangeProgramProps) {
  const t = useTranslations("admin.applicationWorkflow");
  const locale = useLocale();
  const { role } = useCurrentAuth();
  const queryClient = useQueryClient();

  const [programId, setProgramId] = useState("");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canChange = role === userRoles.admin && PROGRAM_CHANGE_STATUSES.has(status);
  const { data: programs = [], isLoading: loadingPrograms } = useAllPublicProgramsQuery({
    enabled: canChange,
  });

  if (!canChange) return null;

  const trimmedReason = reason.trim();
  const isReady = Boolean(programId) && Boolean(trimmedReason);

  async function handleSubmit() {
    if (!isReady) {
      await Swal.fire({ text: t("changeProgramRequired"), icon: "warning" });
      return;
    }
    const res = await Swal.fire({
      title: t("changeProgramConfirmTitle"),
      text: t("changeProgramConfirmDescription"),
      icon: "question",
      showCancelButton: true,
      confirmButtonText: t("confirm"),
      cancelButtonText: t("cancel"),
    });
    if (!res.isConfirmed) return;

    setIsSubmitting(true);
    try {
      await changeApplicationProgramByAdmin(applicationId, programId, trimmedReason);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.applicationDetails(applicationId) }),
        queryClient.invalidateQueries({ queryKey: ["admin", "applications"] }),
      ]);
      setProgramId("");
      setReason("");
      await Swal.fire({ title: t("successTitle"), text: t("changeProgramSuccess"), icon: "success" });
    } catch (err) {
      await Swal.fire({ title: t("errorTitle"), text: getChangeFailureMessage(err, t), icon: "error" });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="rounded-[28px] border border-border bg-card p-6 shadow-[0px_12px_35px_rgba(118,188,33,0.07)]">
      <h2 className="text-xl font-bold text-primary">{t("changeProgramTitle")}</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{t("changeProgramDescription")}</p>

      <div className="mt-5 flex flex-col gap-3">
        <label className="text-sm font-bold text-foreground" htmlFor="change-program-select">
          {t("changeProgramSelectLabel")}
        </label>
        <select
          id="change-program-select"
          value={programId}
          onChange={(event) => setProgramId(event.target.value)}
          disabled={loadingPrograms || isSubmitting}
          className="h-11 w-full rounded-[14px] border border-input bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
        >
          <option value="">
            {loadingPrograms ? t("changeProgramLoading") : t("changeProgramSelectPlaceholder")}
          </option>
          {programs.map((program) => (
            <option key={program.id} value={String(program.id)}>
              {localizedValue(locale, program.name_ar, program.name_en) ||
                program.name_en ||
                program.name_ar ||
                program.name ||
                `#${program.id}`}
            </option>
          ))}
        </select>

        <label className="text-sm font-bold text-foreground" htmlFor="change-program-reason">
          {t("changeProgramReasonLabel")}
        </label>
        <textarea
          id="change-program-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={CHANGE_REASON_MAX_LENGTH}
          disabled={isSubmitting}
          placeholder={t("changeProgramReasonPlaceholder")}
          className="min-h-[96px] w-full rounded-[18px] border border-input bg-background p-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
        />

        <button
          type="button"
          disabled={!isReady || isSubmitting}
          onClick={handleSubmit}
          className="flex h-11 items-center justify-center gap-2 rounded-[16px] bg-secondary text-sm font-bold text-secondary-foreground transition hover:bg-secondary/90 disabled:opacity-50"
        >
          {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <ArrowLeftRight className="size-4" />}
          {isSubmitting ? t("processing") : t("changeProgramButton")}
        </button>
      </div>
    </section>
  );
}
