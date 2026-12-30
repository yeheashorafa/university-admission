"use client";

import { useLocale, useTranslations } from "next-intl";
import { Check, X, Eye, FileCheck } from "lucide-react";
import Swal from "sweetalert2";
import { readApplicationDocuments } from "@/features/admin/application-details/components/application-documents-card";
import { useAdminApplicationDetailsQuery, useEmployeeWorkflowMutations } from "@/hooks/queries/use-admin-queries";
import { getApiErrorMessage } from "@/lib/api/api-error";
import { formatDateTime } from "@/lib/utils/application-formatters";
import { openStaffDocumentFile } from "../utils/open-document-file";
import { documentStatusKey, getDocumentTypeName, type RawBackendDocument } from "../utils/document-verification-filter";

type StudentApplicationDocumentsTableProps = {
  applicationId?: string;
  applicationNo: string;
  studentName: string;
  documents?: RawBackendDocument[];
};

export function StudentApplicationDocumentsTable({
  applicationId = "",
  applicationNo,
  studentName,
  documents = [],
}: StudentApplicationDocumentsTableProps) {
  const messagesT = useTranslations();
  const locale = useLocale();
  const { verifyDocumentMutation } = useEmployeeWorkflowMutations();
  // The verification queue sends no upload date or file name; the application details do.
  const { data: application } = useAdminApplicationDetailsQuery(applicationId);
  const details = new Map(
    readApplicationDocuments(application).map((doc) => [String(doc.id), doc]),
  );

  async function handleVerify(docId: string | number, status: "verified" | "rejected") {
    const actionText = status === "verified" ? (messagesT("admin.documentVerification.studentApplicationDocumentsTable.text1")) : (messagesT("admin.documentVerification.studentApplicationDocumentsTable.text2"));
    const result = await Swal.fire({
      title: messagesT("admin.documentVerification.studentApplicationDocumentsTable.text3", { value0: actionText, value1: actionText }),
      text: messagesT("admin.documentVerification.studentApplicationDocumentsTable.text4", { value0: actionText, value1: actionText }),
      // The server requires a note when a document is rejected, and the student reads it.
      ...(status === "rejected" && {
        input: "textarea" as const,
        inputPlaceholder: messagesT("admin.documentVerification.rejectionReasonPlaceholder"),
        inputAttributes: { maxlength: "2000" },
        inputValidator: (value: string) =>
          value.trim() ? undefined : messagesT("admin.documentVerification.rejectionReasonRequired"),
      }),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: messagesT("admin.applications.confirm"),
      cancelButtonText: messagesT("adminAiProviders.cancel"),
    });

    if (!result.isConfirmed) return;

    try {
      await verifyDocumentMutation.mutateAsync({
        documentId: docId,
        status,
        reviewNotes: status === "verified" ? "تم قبول المستند بواسطة موظف القبول" : String(result.value).trim(),
      });
      await Swal.fire({
        title: messagesT("admin.documentVerification.studentApplicationDocumentsTable.text5"),
        text: messagesT("admin.documentVerification.studentApplicationDocumentsTable.text6", { value0: actionText, value1: status }),
        icon: "success",
      });
    } catch (err) {
      await Swal.fire({
        title: messagesT("admin.applicationWorkflow.errorTitle"),
        text: getApiErrorMessage(err),
        icon: "error",
      });
    }
  }

  async function handlePreview(docId: string | number) {
    try {
      await openStaffDocumentFile(docId);
    } catch (err) {
      await Swal.fire({
        title: messagesT("admin.applicationWorkflow.errorTitle"),
        text: getApiErrorMessage(err),
        icon: "error",
      });
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-[0px_4px_20px_rgba(0,77,64,0.05)]">
      <div className="flex flex-col justify-between gap-2 border-b border-border pb-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-primary">
            <FileCheck className="size-6 text-secondary" />
            {messagesT("admin.documentVerification.studentApplicationDocumentsTable.h21")}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {messagesT("admin.documentVerification.studentApplicationDocumentsTable.p1", { value0: studentName, value1: applicationNo, value2: studentName, value3: applicationNo })}
          </p>
        </div>
      </div>

      {documents.length === 0 ? (
        <div className="p-8 text-center text-sm text-muted-foreground">
          {messagesT("admin.documentVerification.studentApplicationDocumentsTable.div1")}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/60 text-muted-foreground">
                <th className="p-3 text-start">{messagesT("application.steps.documents.documentName")}</th>
                <th className="p-3 text-start">{messagesT("admin.applicationDetails.documentsSection.fileName")}</th>
                <th className="p-3 text-start">{messagesT("admin.applicationDetails.documentsSection.uploadedAt")}</th>
                <th className="p-3 text-start">{messagesT("admin.documentVerification.studentApplicationDocumentsTable.th2")}</th>
                <th className="p-3 text-center">{messagesT("admin.documentVerification.studentApplicationDocumentsTable.th3")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {documents.map((doc) => {
                const docName = getDocumentTypeName(doc, locale) || messagesT("notifications.typeDocument");
                const detail = details.get(String(doc.id));
                const uploadDate = formatDateTime(detail?.created_at, locale);
                const docStatus = doc.verification_status || doc.status || "pending";

                return (
                  <tr key={doc.id} className="hover:bg-muted/30">
                    <td className="p-3 font-bold text-foreground">{docName}</td>
                    <td className="p-3 text-xs text-muted-foreground">
                      <span className={detail?.original_name ? "block min-w-36 max-w-56 wrap-anywhere" : undefined}>
                        <bdi>{detail?.original_name || "—"}</bdi>
                      </span>
                    </td>
                    <td className="p-3 text-xs text-muted-foreground">{uploadDate}</td>
                    <td className="p-3 text-xs font-bold">
                      <span className="inline-flex rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-primary">
                        {messagesT(`admin.applicationDetails.documentsSection.statuses.${documentStatusKey(docStatus)}`)}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePreview(doc.id)}
                          className="rounded-lg border border-border bg-background p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                          title={messagesT("admin.documentVerification.studentApplicationDocumentsTable.button2")}
                        >
                          <Eye className="size-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleVerify(doc.id, "verified")}
                          className="rounded-lg bg-emerald-500/10 p-1.5 text-emerald-700 dark:text-emerald-300 transition hover:bg-emerald-500/20"
                          title={messagesT("admin.documentVerification.studentApplicationDocumentsTable.button3")}
                        >
                          <Check className="size-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleVerify(doc.id, "rejected")}
                          className="rounded-lg bg-destructive/10 p-1.5 text-destructive transition hover:bg-destructive/20"
                          title={messagesT("admin.documentVerification.studentApplicationDocumentsTable.button4")}
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
