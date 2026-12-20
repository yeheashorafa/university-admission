"use client";

import { useLocale , useTranslations} from "next-intl";
import { Loader2, FileText, Upload, Check, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { DocumentsHeader } from "./components/documents-header";
import { ListSkeleton } from "@/components/common/loading/list-skeleton";
import { ErrorState } from "@/components/common/error-state";
import { UploadGuidelinesCard } from "./components/upload-guidelines-card";
import { DocumentsSubmitCard } from "./components/documents-submit-card";
import { AdditionalDocumentsSection } from "./components/additional-documents-section";
import { useMyDocumentsQuery, useUploadDocumentMutation, useDeleteDocumentMutation, useCanDeleteDocuments } from "@/hooks/queries/use-documents-queries";
import { useDocumentTypesQuery } from "@/hooks/queries/use-public-catalog-queries";
import { isVerificationError } from "@/lib/api/api-error";
import { uploadLimitKey } from "@/lib/upload-limits";
import { documentStatusClass, documentStatusKey, documentTypeLabel } from "./data/document-display";
import { VerificationRequired, useStudentNeedsVerification } from "@/components/common/verification-required";

export function DocumentsPage() {
  const messagesT = useTranslations();
  const locale = useLocale();
  const isAr = locale === "ar";

  const { data: myDocs, isLoading: loadingDocs, isError: docsError, error: docsErr, refetch } = useMyDocumentsQuery();
  const { data: docTypes, isLoading: loadingTypes } = useDocumentTypesQuery();

  const uploadMutation = useUploadDocumentMutation();
  const deleteMutation = useDeleteDocumentMutation();
  const canDeleteDocuments = useCanDeleteDocuments();

  const [selectedTypeId, setSelectedTypeId] = useState<string | number>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function handleUpload() {
    if (!selectedTypeId || !selectedFile) {
      toast.error(messagesT("documents.page.text1"));
      return;
    }

    try {
      await uploadMutation.mutateAsync({
        documentType: String(selectedTypeId),
        file: selectedFile,
      });
      toast.success(messagesT("documents.page.text2"));
      setSelectedFile(null);
      // The input keeps the name of the sent file unless it is emptied too.
      if (fileInput.current) fileInput.current.value = "";
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      const isVerification = isVerificationError(err);
      let errorMsg = messagesT("documents.additionalDocumentsSection.text7");

      const limitKey = uploadLimitKey(err);
      if (limitKey) {
        errorMsg = messagesT(`documents.${limitKey}`);
      } else if (status === 403) {
        if (isVerification) {
          errorMsg = messagesT("documents.additionalDocumentsSection.text8");
        } else {
          errorMsg = messagesT("documents.additionalDocumentsSection.text9");
        }
      } else if (status === 422) {
        errorMsg = messagesT("documents.errors.invalidFile");
      } else if ((status ?? 0) >= 500 || !status) {
        errorMsg = messagesT("documents.additionalDocumentsSection.text12");
      }

      toast.error(errorMsg);
    }
  }

  async function handleDelete(docId: string | number) {
    try {
      await deleteMutation.mutateAsync(String(docId));
      toast.success(messagesT("documents.page.text3"));
    } catch (err: unknown) {
      const errorMsg = (err as Error)?.message || (messagesT("documents.page.text4"));
      toast.error(errorMsg);
    }
  }

  const safeDocTypes = Array.isArray(docTypes) ? docTypes : [];
  const needsVerification = useStudentNeedsVerification(docsErr);
  const safeMyDocs = Array.isArray(myDocs) ? myDocs : [];

  return (
    <div className="flex flex-1 flex-col">
      <main className="app-container flex flex-1 flex-col gap-8 py-10">
        <DocumentsHeader />

        {needsVerification ? (
          <VerificationRequired />
        ) : loadingDocs || loadingTypes ? (
          <ListSkeleton items={5} />
        ) : docsError ? (
          <ErrorState
            title={messagesT("documents.page.h32")}
            description={(docsErr as Error)?.message || messagesT("applicationsPage.page.p2")}
            onRetry={() => void refetch()}
            retryLabel={messagesT("adminAiProviders.retry")}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="flex flex-col gap-6 lg:col-span-8">
              {/* Direct Upload Form */}
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-foreground">
                  {messagesT("documents.page.h33")}
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1">
                      {messagesT("documents.page.label1")}
                    </label>
                    <select
                      value={selectedTypeId}
                      onChange={(e) => setSelectedTypeId(e.target.value)}
                      className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-primary"
                    >
                      <option value="">{messagesT("documents.additionalDocumentsSection.option1")}</option>
                      {safeDocTypes.map((dt) => {
                        const displayName = isAr
                          ? dt.display_name_ar || dt.name
                          : dt.display_name_en || dt.name;
                        const isReq = dt.is_required ?? dt.isRequired;

                        return (
                          <option key={dt.id} value={dt.id}>
                            {displayName} {isReq ? `(${messagesT("documents.required")})` : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1">
                      {messagesT("documents.page.label2")}
                    </label>
                    <input
                      ref={fileInput}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-muted-foreground file:mr-2 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                    />
                    <p className="mt-1 text-2xs text-muted-foreground">{messagesT("documents.supportedFormats")}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={uploadMutation.isPending}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-xs font-bold text-primary-foreground hover:bg-primary/95 transition disabled:opacity-50"
                >
                  {uploadMutation.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Upload className="size-4" />
                  )}
                  {messagesT("documents.page.button1")}
                </button>
              </div>

              {/* Uploaded Documents List */}
              <div className="space-y-4">
                <h3 className="text-base font-bold text-foreground">
                  {messagesT("documents.page.h34")}
                </h3>

                {safeMyDocs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-8 text-center text-sm text-muted-foreground">
                    {messagesT("documents.page.div1")}
                  </div>
                ) : (
                  safeMyDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="size-6 text-primary shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-foreground">
                            {documentTypeLabel(doc, safeDocTypes, locale) ||
                            messagesT("documents.unnamedDocument", { id: String(doc.id) })}
                          </p>
                          <p className="text-2xs text-muted-foreground mt-0.5">
                            {doc.notes || doc.fileUrl || (doc.uploadedAt ? `Uploaded: ${doc.uploadedAt}` : "")}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-2xs font-bold ${documentStatusClass(doc.status)}`}>
                          {doc.status === "verified" && <Check className="size-3" />}
                          {messagesT(documentStatusKey(doc.status))}
                        </span>

                        {canDeleteDocuments && (
                        <button
                          type="button"
                          onClick={() => handleDelete(doc.id)}
                          disabled={deleteMutation.isPending}
                          className="p-2 text-muted-foreground hover:text-red-600 transition"
                          title={messagesT("documents.page.button2")}
                        >
                          <Trash2 className="size-4" />
                        </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <aside className="flex flex-col gap-6 lg:col-span-4">
              <UploadGuidelinesCard />
              <DocumentsSubmitCard />
            </aside>
          </div>
        )}

        <AdditionalDocumentsSection />
      </main>
    </div>
  );
}