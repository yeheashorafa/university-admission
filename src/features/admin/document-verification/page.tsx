"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import Swal from "sweetalert2";
import { DocumentVerificationHeader } from "./components/document-verification-header";
import { VerificationQueue } from "./components/verification-queue";
import { DocumentComparisonPanel } from "./components/document-comparison-panel";
import {
  type VerificationQueueItem,
  type VerificationStatus,
} from "./data/document-verification.data";
import {
  DOCUMENT_QUEUE_PARAMS,
  flattenPendingDocumentQueue,
  type RawBackendApplication,
} from "./utils/document-verification-filter";
import {
  useEmployeeApplicationsQuery,
  useEmployeeWorkflowMutations,
} from "@/hooks/queries/use-admin-queries";
import { getApiErrorMessage } from "@/lib/api/api-error";
import { ErrorState } from "@/components/common/error-state";
import {
  itemBelongsToApplication,
  resolveActiveItem,
} from "./utils/resolve-active-item";

type AdminDocumentVerificationPageProps = {
  applicationId?: string;
};

export function AdminDocumentVerificationPage({
  applicationId,
}: AdminDocumentVerificationPageProps) {
  const t = useTranslations("admin");
  const locale = useLocale();

  const {
    data: apiApplications,
    isLoading,
    isError,
    error,
    refetch,
  } = useEmployeeApplicationsQuery(DOCUMENT_QUEUE_PARAMS);
  const { verifyDocumentMutation, requestRevisionMutation } = useEmployeeWorkflowMutations();

  const [userSelectedId, setUserSelectedId] = useState<string | null>(null);

  const queue = useMemo<VerificationQueueItem[]>(() => {
    const list = Array.isArray(apiApplications) ? apiApplications : [];
    return flattenPendingDocumentQueue(list as RawBackendApplication[], locale);
  }, [apiApplications, locale]);

  // With a route application only its own items are eligible; there is no fallback to another
  // application's first item (see resolveActiveItem).
  const { item: activeItem, status: activeStatus } = useMemo(
    () => resolveActiveItem({ queue, selectedId: userSelectedId, routeApplicationId: applicationId }),
    [queue, userSelectedId, applicationId],
  );
  const activeId = activeItem?.id ?? "";
  const visibleQueue = useMemo(
    () => (applicationId ? queue.filter((item) => itemBelongsToApplication(item, applicationId)) : queue),
    [queue, applicationId],
  );

  // Checked when the button is pressed and again once the confirmation closes.
  const canActOn = (item: VerificationQueueItem | null) =>
    Boolean(item) && (!applicationId || itemBelongsToApplication(item as VerificationQueueItem, applicationId));

  function handleSelectItem(itemId: string) {
    setUserSelectedId(itemId);
  }

  async function handleChangeStatus(status: VerificationStatus) {
    if (!activeItem || !canActOn(activeItem)) return;

    const confirmText =
      status === "approved"
        ? t("documentVerification.confirmApprove")
        : status === "rejected"
          ? t("documentVerification.confirmReject")
          : `${t("documentVerification.confirmReupload")}\n${t("documentVerification.revisionNotice")}`;

    const result = await Swal.fire({
      title: t("documentVerification.confirmActionTitle"),
      text: confirmText,
      ...(status === "reupload_requested" && {
        input: "textarea" as const,
        inputPlaceholder: t("documentVerification.notePlaceholder"),
        inputAttributes: { maxlength: "1000" },
        inputValidator: (value: string) =>
          value.trim() ? undefined : t("applicationWorkflow.decisionReasonRequired"),
      }),
      // The server requires a note when a document is rejected, and the student reads it.
      ...(status === "rejected" && {
        input: "textarea" as const,
        inputPlaceholder: t("documentVerification.rejectionReasonPlaceholder"),
        inputAttributes: { maxlength: "2000" },
        inputValidator: (value: string) =>
          value.trim() ? undefined : t("documentVerification.rejectionReasonRequired"),
      }),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("documentVerification.confirm"),
      cancelButtonText: t("documentVerification.cancel"),
    });

    if (!result.isConfirmed || !canActOn(activeItem)) return;

    try {
      const docId = activeItem.documentId;
      const appId = activeItem.applicationId;

      if (!docId || !appId) {
        await Swal.fire({
          title: t("states.common.errorTitle"),
          text: t("states.documentVerification.missingIds"),
          icon: "error",
        });
        return;
      }

      if (status === "approved" || status === "rejected") {
        // Endpoint: POST /api/v1/admission_employee/documents/{document}/verify
        await verifyDocumentMutation.mutateAsync({
          documentId: docId,
          status: status === "approved" ? "verified" : "rejected",
          reviewNotes: status === "rejected" ? String(result.value).trim() : "تم التدقيق عبر بوابة موظف القبول",
        });
      } else {
        // Endpoint: POST /api/v1/admission_employee/applications/{id}/request-revision
        await requestRevisionMutation.mutateAsync({ id: appId, reason: String(result.value).trim() });
      }

      const successText =
        status === "approved"
          ? t("documentVerification.approvedSuccessfully")
          : status === "rejected"
            ? t("documentVerification.rejectedSuccessfully")
            : t("documentVerification.reuploadRequestedSuccessfully");

      await Swal.fire({
        title: t("documentVerification.successTitle"),
        text: successText,
        icon: "success",
        confirmButtonText: t("documentVerification.ok"),
      });
    } catch (err) {
      await Swal.fire({
        title: t("states.documentVerification.verifyErrorTitle"),
        text: getApiErrorMessage(err),
        icon: "error",
      });
    }
  }

  async function handleSendNote() {
    if (!activeItem || !canActOn(activeItem)) return;

    const result = await Swal.fire({
      title: t("documentVerification.sendNoteToStudent"),
      text: t("documentVerification.revisionNotice"),
      input: "textarea",
      inputAttributes: { maxlength: "1000" },
      inputValidator: (value: string) =>
        value.trim() ? undefined : t("applicationWorkflow.decisionReasonRequired"),
      inputPlaceholder: t("documentVerification.notePlaceholder"),
      showCancelButton: true,
      confirmButtonText: t("documentVerification.send"),
      cancelButtonText: t("documentVerification.cancel"),
    });

    if (!result.isConfirmed || !result.value || !canActOn(activeItem)) return;

    try {
      const appId = activeItem.applicationId;
      if (!appId) {
        await Swal.fire({
          title: t("states.common.errorTitle"),
          text: t("states.documentVerification.missingIds"),
          icon: "error",
        });
        return;
      }
      await requestRevisionMutation.mutateAsync({ id: appId, reason: String(result.value).trim() });

      await Swal.fire({
        title: t("documentVerification.successTitle"),
        text: t("documentVerification.noteSentSuccessfully"),
        icon: "success",
        confirmButtonText: t("documentVerification.ok"),
      });
    } catch (err) {
      await Swal.fire({
        title: t("states.common.errorTitle"),
        text: getApiErrorMessage(err),
        icon: "error",
      });
    }
  }

  return (
    <>
      <div className="flex flex-col gap-8">
        <DocumentVerificationHeader />



        {isLoading ? (
          <div className="rounded-[28px] border border-border bg-card p-12 text-center text-muted-foreground">
            {t("states.documentVerification.loading")}
          </div>
        ) : isError ? (
          <ErrorState
            title={t("states.documentVerification.loadErrorTitle")}
            description={error instanceof Error ? error.message : t("states.documentVerification.loadErrorDescription")}
            onRetry={() => void refetch()}
          />
        ) : activeStatus === "no-pending-for-application" ? (
          <div
            role="status"
            data-testid="no-pending-for-application"
            className="rounded-[28px] border border-dashed border-border bg-card p-12 text-center text-muted-foreground"
          >
            {t("states.noPendingForApplication")}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <aside className="xl:col-span-4">
              <VerificationQueue
                queue={visibleQueue}
                activeId={activeId}
                onSelectItem={handleSelectItem}
              />
            </aside>

            <section className="xl:col-span-8">
              <DocumentComparisonPanel
                item={activeItem ?? undefined}
                onApprove={() => handleChangeStatus("approved")}
                onReject={() => handleChangeStatus("rejected")}
                onRequestReupload={() => handleChangeStatus("reupload_requested")}
                onSendNote={handleSendNote}
              />
            </section>
          </div>
        )}
      </div>
    </>
  );
}


