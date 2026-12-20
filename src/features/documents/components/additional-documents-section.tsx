"use client";

import { localizedValue } from "@/lib/locale";
import { useTranslations } from "next-intl";

import { useRef, useState } from "react";
import { useLocale } from "next-intl";
import {
  FilePlus,
  UploadCloud,
  Trash2,
  FileText,
  Loader2,
} from "lucide-react";
import Swal from "sweetalert2";
import { useDocumentTypesQuery } from "@/hooks/queries/use-public-catalog-queries";
import { useMyDocumentsQuery, useUploadDocumentMutation, useDeleteDocumentMutation, useCanDeleteDocuments } from "@/hooks/queries/use-documents-queries";
import { isVerificationError } from "@/lib/api/api-error";
import { uploadLimitKey } from "@/lib/upload-limits";
import { isRequiredDocument } from "@/features/application/utils/document-rules";
import { documentStatusClass, documentStatusKey, documentTypeLabel } from "../data/document-display";

export function AdditionalDocumentsSection() {
  const messagesT = useTranslations();
  const locale = useLocale();

  const { data: documentTypes } = useDocumentTypesQuery();
  const { data: myDocs } = useMyDocumentsQuery();
  const uploadMutation = useUploadDocumentMutation();
  const deleteMutation = useDeleteDocumentMutation();
  const canDeleteDocuments = useCanDeleteDocuments();

  const [selectedTypeId, setSelectedTypeId] = useState<string | number>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Required documents, whichever identity document applies, belong to the main list above.
  const isOptional = ({ name = "", is_required }: { name?: string; is_required?: boolean }) =>
    !isRequiredDocument({ name, is_required }, true) && !isRequiredDocument({ name, is_required }, false);

  const activeDocTypes = (
    documentTypes || [
      { id: 1, name: "Other Document", display_name_ar: "مستند إضافي آخر", display_name_en: "Other Document" },
    ]
  ).filter(isOptional);

  const optionalDocs = (myDocs ?? []).filter((doc) => {
    const type = documentTypes?.find((entry) => String(entry.id) === String(doc.document_type_id)) ?? doc.document_type;
    return !type || isOptional(type);
  });

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      await Swal.fire({
        title: messagesT("documents.additionalDocumentsSection.text1"),
        text: messagesT("documents.additionalDocumentsSection.text2"),
        icon: "warning",
        confirmButtonText: messagesT("documents.additionalDocumentsSection.text3"),
      });
      return;
    }

    const typeIdToUse = selectedTypeId || activeDocTypes[0]?.id || 1;

    try {
      await uploadMutation.mutateAsync({
        documentType: String(typeIdToUse),
        file: selectedFile,
      });
      await Swal.fire({
        title: messagesT("documents.additionalDocumentsSection.text4"),
        text: messagesT("documents.additionalDocumentsSection.text5"),
        icon: "success",
        confirmButtonText: messagesT("documents.additionalDocumentsSection.text6"),
      });
      // Ready for the next file once the message is closed. The input is emptied with the state.
      setSelectedFile(null);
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

      await Swal.fire({
        title: messagesT("documents.additionalDocumentsSection.text13"),
        text: errorMsg,
        icon: "error",
        confirmButtonText: messagesT("documents.additionalDocumentsSection.text3"),
      });
    }
  }

  async function handleRemove(docId: string | number) {
    const result = await Swal.fire({
      title: messagesT("documents.additionalDocumentsSection.text14"),
      text: messagesT("documents.additionalDocumentsSection.text15"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: messagesT("documents.additionalDocumentsSection.text16"),
      cancelButtonText: messagesT("adminAiProviders.cancel"),
    });

    if (result.isConfirmed) {
      try {
        await deleteMutation.mutateAsync(String(docId));
      } catch {
        // Handled by react query error toast
      }
    }
  }

  return (
    <section className="space-y-6 rounded-2xl border border-border bg-card p-6 shadow-[0px_4px_20px_rgba(0,77,64,0.05)] md:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 border-b border-border pb-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2.5 text-2xl font-bold text-primary">
            <FilePlus className="size-6 text-secondary" />
            {messagesT("documents.additionalDocumentsSection.h21")}
          </h2>
          <p className="mt-1 leading-6 text-muted-foreground text-sm">
            {messagesT("documents.additionalDocumentsSection.p1")}
          </p>
        </div>
        <span className="w-max rounded-full bg-secondary/15 px-3 py-1 text-xs font-bold text-secondary">
          {messagesT("documents.additionalDocumentsSection.span1")}
        </span>
      </div>

      {/* Upload Form */}
      <form onSubmit={handleUpload} className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <label className="mb-2 block text-xs font-bold text-foreground">
            {messagesT("documents.additionalDocumentsSection.label1")}
          </label>
          <select
            value={selectedTypeId}
            onChange={(e) => setSelectedTypeId(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">{messagesT("documents.additionalDocumentsSection.option1")}</option>
            {activeDocTypes.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {localizedValue(locale, opt.display_name_ar, opt.display_name_en) || opt.name}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-5">
          <label className="mb-2 block text-xs font-bold text-foreground">
            {messagesT("documents.additionalDocumentsSection.label2")}
          </label>
          <input
            ref={fileInput}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={handleFileChange}
            className="w-full rounded-xl border border-border bg-background p-1.5 text-xs text-muted-foreground file:me-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-primary hover:file:bg-primary/20"
          />
          <p className="mt-1 text-xs text-muted-foreground">{messagesT("documents.supportedFormats")}</p>
        </div>

        <div className="flex items-end lg:col-span-2">
          <button
            type="submit"
            disabled={uploadMutation.isPending}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
          >
            {uploadMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <UploadCloud className="size-4" />
            )}
            {messagesT("documents.additionalDocumentsSection.button1")}
          </button>
        </div>
      </form>

      {/* Uploaded Optional Documents Table / List */}
      <div className="mt-6 space-y-3">
        <h3 className="text-sm font-bold text-primary">
          {messagesT("documents.additionalDocumentsSection.h31")} ({optionalDocs.length})
        </h3>

        {optionalDocs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-muted/40 p-5 text-center text-xs text-muted-foreground">
            {messagesT("documents.additionalDocumentsSection.p2")}
          </p>
        ) : (
          <div className="divide-y divide-border rounded-xl border border-border bg-background">
            {optionalDocs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
                    <FileText className="size-5" />
                  </div>
                  <div>
                    <p className="font-bold text-foreground">
                      {documentTypeLabel(doc, documentTypes, locale) ||
                      messagesT("documents.unnamedDocument", { id: String(doc.id) })}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {doc.fileUrl || (doc.uploadedAt ? `Uploaded: ${doc.uploadedAt}` : "")}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${documentStatusClass(doc.status)}`}>
                    {messagesT(documentStatusKey(doc.status))}
                  </span>

                  {canDeleteDocuments && (
                  <button
                    type="button"
                    onClick={() => handleRemove(doc.id)}
                    disabled={deleteMutation.isPending}
                    className="inline-flex size-9 items-center justify-center rounded-lg bg-destructive/10 text-destructive transition hover:bg-destructive/20 disabled:opacity-50"
                    title={messagesT("documents.additionalDocumentsSection.button2")}
                  >
                    <Trash2 className="size-4" />
                  </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
