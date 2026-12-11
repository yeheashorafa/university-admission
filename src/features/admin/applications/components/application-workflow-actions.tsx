"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Swal from "sweetalert2";
import { userRoles } from "@/constants/roles";
import {
  useEmployeeWorkflowMutations,
  useHeadWorkflowMutations,
} from "@/hooks/queries/use-admin-queries";
import { getApiErrorMessage } from "@/lib/api/api-error";

import type { WorkflowApplication } from "../data/applications-workflow.data";
import type { AuthUser } from "@/services/auth.service";

const DECISION_REASON_MAX_LENGTH = 1000;

type ApplicationWorkflowActionsProps = {
  application: WorkflowApplication;
  role?: string | null;
  currentUser?: AuthUser | null;
  onSuccessAction?: () => void;
};

export function ApplicationWorkflowActions({
  application,
  role,
  currentUser,
  onSuccessAction,
}: ApplicationWorkflowActionsProps) {
  const t = useTranslations("admin.applicationWorkflow");
  const tStates = useTranslations("admin.states");
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    acceptMutation: employeeAcceptMutation,
    forwardMutation,
    requestRevisionMutation,
  } = useEmployeeWorkflowMutations();

  const {
    acceptMutation: headAcceptMutation,
    rejectMutation: headRejectMutation,
  } = useHeadWorkflowMutations();

  const isEmployee = role === userRoles.admissionEmployee;
  const isDepartmentHead = role === userRoles.departmentHead;
  const status = application.currentStatus;
  const applicationId = application.id;

  const isAssignedToCurrentUser =
    String(application.assignedReviewerId) === String(currentUser?.id);

  // A decision needs the student's program; a draft without one cannot be decided on.
  const hasProgram = application.hasProgram !== false;

  const showEmployeeActions =
    isEmployee &&
    (status === "under_review" || status === "returned_to_employee") &&
    isAssignedToCurrentUser;

  const showDepartmentHeadActions =
    isDepartmentHead && status === "forwarded_to_department_head";

  async function handleEmployeeAccept() {
    const reason = note.trim();
    if (!reason) {
      await Swal.fire({ text: t("decisionReasonRequired"), icon: "warning" });
      return;
    }

    const res = await Swal.fire({
      title: tStates("workflow.confirmAcceptTitle"),
      text: tStates("workflow.confirmAcceptText"),
      icon: "question",
      showCancelButton: true,
      confirmButtonText: tStates("workflow.confirmAcceptButton"),
      cancelButtonText: t("cancel"),
    });
    if (!res.isConfirmed) return;

    setIsSubmitting(true);
    try {
      await employeeAcceptMutation.mutateAsync({ id: applicationId, reason });
      await Swal.fire({
        title: t("successTitle"),
        text: tStates("workflow.acceptedSuccess"),
        icon: "success",
      });
      onSuccessAction?.();
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 403) {
        await Swal.fire({
          title: tStates("common.errorTitle"),
          text: tStates("workflow.acceptForbidden"),
          icon: "error",
        });
      } else if (status === 404) {
        await Swal.fire({
          title: tStates("common.errorTitle"),
          text: "BACKEND_ENDPOINT_NOT_DEPLOYED_OR_ROUTE_MISMATCH",
          icon: "error",
        });
      } else {
        await Swal.fire({
          title: tStates("common.errorTitle"),
          text: getApiErrorMessage(err),
          icon: "error",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleEmployeeForward() {
    const res = await Swal.fire({
      title: tStates("workflow.confirmForwardTitle"),
      text: tStates("workflow.confirmForwardText"),
      icon: "question",
      showCancelButton: true,
      confirmButtonText: tStates("workflow.forwardButton"),
      cancelButtonText: t("cancel"),
    });
    if (!res.isConfirmed) return;

    setIsSubmitting(true);
    try {
      await forwardMutation.mutateAsync({ id: applicationId });
      await Swal.fire({ title: t("successTitle"), text: tStates("workflow.forwardedSuccess"), icon: "success" });
      onSuccessAction?.();
    } catch (err) {
      await Swal.fire({ title: tStates("common.errorTitle"), text: getApiErrorMessage(err), icon: "error" });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleEmployeeRequestRevision() {
    const reason = note.trim();
    if (!reason) {
      await Swal.fire({ text: t("decisionReasonRequired"), icon: "warning" });
      return;
    }

    const res = await Swal.fire({
      title: t("confirmTitle"),
      text: t("confirmDescription"),
      icon: "question",
      showCancelButton: true,
      confirmButtonText: t("confirm"),
      cancelButtonText: t("cancel"),
    });
    if (!res.isConfirmed) return;

    setIsSubmitting(true);
    try {
      await requestRevisionMutation.mutateAsync({ id: applicationId, reason });
      setNote("");
      await Swal.fire({ title: t("successTitle"), text: tStates("workflow.revisionRequestedSuccess"), icon: "success" });
      onSuccessAction?.();
    } catch (err) {
      await Swal.fire({ title: tStates("common.errorTitle"), text: getApiErrorMessage(err), icon: "error" });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleHeadAccept() {
    const reason = note.trim().slice(0, DECISION_REASON_MAX_LENGTH);
    if (!reason) {
      await Swal.fire({ text: t("acceptReasonRequired"), icon: "warning" });
      return;
    }
    const res = await Swal.fire({
      title: tStates("workflow.confirmAcceptTitle"),
      text: tStates("workflow.confirmAcceptText"),
      icon: "question",
      showCancelButton: true,
      confirmButtonText: tStates("workflow.acceptButton"),
      cancelButtonText: t("cancel"),
    });
    if (!res.isConfirmed) return;

    setIsSubmitting(true);
    try {
      await headAcceptMutation.mutateAsync({ id: applicationId, reason });
      setNote("");
      await Swal.fire({ title: t("successTitle"), text: tStates("workflow.acceptedSuccess"), icon: "success" });
      onSuccessAction?.();
    } catch (err) {
      await Swal.fire({ title: tStates("common.errorTitle"), text: getApiErrorMessage(err), icon: "error" });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleHeadReject() {
    const reason = note.trim();
    if (!reason) {
      await Swal.fire({ title: tStates("workflow.rejectReasonRequiredTitle"), text: tStates("workflow.rejectReasonRequiredText"), icon: "warning" });
      return;
    }
    const res = await Swal.fire({
      title: tStates("workflow.confirmRejectTitle"),
      text: tStates("workflow.confirmRejectText"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: tStates("workflow.rejectButton"),
      cancelButtonText: t("cancel"),
    });
    if (!res.isConfirmed) return;

    setIsSubmitting(true);
    try {
      await headRejectMutation.mutateAsync({ id: applicationId, reason });
      setNote("");
      await Swal.fire({ title: t("successTitle"), text: tStates("workflow.rejectedSuccess"), icon: "success" });
      onSuccessAction?.();
    } catch (err) {
      await Swal.fire({ title: tStates("common.errorTitle"), text: getApiErrorMessage(err), icon: "error" });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!showEmployeeActions && !showDepartmentHeadActions) {
    return null;
  }

  return (
    <section className="rounded-[28px] border border-border bg-card p-6 shadow-[0px_12px_35px_rgba(118,188,33,0.07)]">
      <h2 className="text-xl font-bold text-primary">{t("actionsTitle")}</h2>

      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {showEmployeeActions
          ? tStates("workflow.employeeGuidance")
          : t("headActionsDescription")}
      </p>

      <textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder={t("notePlaceholder")}
        maxLength={DECISION_REASON_MAX_LENGTH}
        disabled={isSubmitting}
        className="mt-5 min-h-[120px] w-full rounded-[18px] border border-input bg-background p-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
      />

      {!hasProgram && (
        <p role="alert" className="mt-3 text-sm font-medium text-destructive">
          {t("decisionBlockedNoProgram")}
        </p>
      )}

      {showDepartmentHeadActions && hasProgram && !note.trim() && (
        <p role="alert" className="mt-2 text-xs font-medium text-destructive">
          {t("acceptReasonRequired")}
        </p>
      )}

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {showEmployeeActions && (
          <>
            <button
              type="button"
              disabled={isSubmitting || !hasProgram}
              onClick={handleEmployeeAccept}
              className="h-11 rounded-[16px] border border-primary/40 bg-primary/10 text-sm font-bold text-primary transition hover:bg-primary/15 disabled:opacity-50"
            >
              {isSubmitting ? tStates("common.processing") : tStates("workflow.acceptApplication")}
            </button>
            
            <button
              type="button"
              disabled={isSubmitting || !hasProgram}
              onClick={handleEmployeeForward}
              className="h-11 rounded-[16px] border border-secondary/40 bg-secondary/10 text-sm font-bold text-secondary transition hover:bg-secondary/15 disabled:opacity-50"
            >
              {isSubmitting ? tStates("common.processing") : tStates("workflow.forwardToHead")}
            </button>

            <button
              type="button"
              disabled={isSubmitting || !hasProgram}
              onClick={handleEmployeeRequestRevision}
              className="h-11 rounded-[16px] border border-warning/40 bg-warning/10 text-sm font-bold text-warning transition hover:bg-warning/15 disabled:opacity-50"
            >
              {isSubmitting ? tStates("common.processing") : tStates("workflow.requestRevision")}
            </button>
          </>
        )}

        {showDepartmentHeadActions && (
          <>
            <button
              type="button"
              disabled={isSubmitting || !hasProgram || !note.trim()}
              onClick={handleHeadAccept}
              className="h-11 rounded-[16px] bg-secondary text-sm font-bold text-secondary-foreground transition hover:bg-secondary/90 disabled:opacity-50"
            >
              {isSubmitting ? tStates("common.processing") : tStates("workflow.acceptApplication")}
            </button>

            <button
              type="button"
              disabled={isSubmitting || !hasProgram}
              onClick={handleHeadReject}
              className="h-11 rounded-[16px] bg-destructive text-sm font-bold text-destructive-foreground transition hover:bg-destructive/90 disabled:opacity-50"
            >
              {isSubmitting ? tStates("common.processing") : tStates("workflow.rejectApplication")}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
