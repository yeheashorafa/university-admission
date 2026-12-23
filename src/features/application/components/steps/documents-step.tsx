"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useRef } from "react";
import { Upload, Check, AlertCircle, FileText, Loader2 } from "lucide-react";
import { useDocumentTypesQuery } from "@/hooks/queries/use-public-catalog-queries";
import {
  uploadDocument,
  attachDocumentToApplication,
} from "@/services/documents.service";
import { toast } from "sonner";
import { uploadLimitKey } from "@/lib/upload-limits";
import { useStudentAiConsent } from "@/hooks/queries/use-ai-consent-queries";
import { canPledgeDocument, documentTypesFor, isRequiredDocument, SECONDARY_CERTIFICATE_TYPE_NAME } from "../../utils/document-rules";
import { AiConsentCard } from "../ai-consent-card";
import type { ApplicationDocument } from "../../types/application-form.types";

type DocumentsStepProps = {
  documents: ApplicationDocument[];
  onChange: (updatedDocs: ApplicationDocument[]) => void;
  applicationId?: string | number | null;
  /**
   * The secondary school data was typed by the student and is unconfirmed: the secondary school
   * certificate must then be uploaded, and a pledge to upload it later is not accepted.
   */
  certificateMandatory?: boolean;
  /** A student with a national ID also owes the two faces of the ID card. */
  hasNationalId?: boolean;
};

export { SECONDARY_CERTIFICATE_TYPE_NAME };

export function DocumentsStep({
  documents,
  onChange,
  applicationId,
  certificateMandatory = false,
  hasNationalId = true,
}: DocumentsStepProps) {
  const locale = useLocale();
  const t = useTranslations("application");
  const commonT = useTranslations("common");
  const documentsT = useTranslations("documents");
  const consent = useStudentAiConsent();
  const [loadingDocId, setLoadingDocId] = useState<string | number | null>(
    null,
  );
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const { data: documentTypes, isLoading: isLoadingTypes } =
    useDocumentTypesQuery();

  const activeDocTypes = documentTypesFor(Array.isArray(documentTypes) ? documentTypes : [], hasNationalId);
  const isMandatoryCertificate = (type: { name: string }) =>
    certificateMandatory && type.name === SECONDARY_CERTIFICATE_TYPE_NAME;
  const isRequired = (type: { name: string; is_required?: boolean }) =>
    isRequiredDocument(type, hasNationalId);
  const canPledge = (type: { name: string; is_required?: boolean }) =>
    canPledgeDocument(type, { hasNationalId, certificateNeedsUpload: certificateMandatory });
  const showPledgeColumn = activeDocTypes.some(isRequired);
  const offersPledge = activeDocTypes.some(canPledge);

  const handleFileSelect = async (
    docTypeId: string | number,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    // The File is kept; the field is emptied so that choosing the same file again fires a change.
    e.target.value = "";
    if (!file) return;

    setLoadingDocId(docTypeId);
    try {
      const uploadedDoc = await uploadDocument({
        file,
        document_type_id: docTypeId,
      });

      const uploadedDocId =
        uploadedDoc.id ?? (uploadedDoc as { id?: string | number }).id;

      if (applicationId) {
        // Strict: Do not swallow attach error
        await attachDocumentToApplication(applicationId, uploadedDocId);
      }

      const docTypeIdStr = String(docTypeId);
      const nextDocs = [...documents];
      const existingIdx = nextDocs.findIndex(
        (d) => String(d.documentTypeId) === docTypeIdStr,
      );

      const updatedItem: ApplicationDocument = {
        documentTypeId: docTypeIdStr,
        uploadedDocumentId: uploadedDocId,
        uploaded: true,
        pledge: false,
        fileName: file.name,
      };

      if (existingIdx >= 0) {
        nextDocs[existingIdx] = updatedItem;
      } else {
        nextDocs.push(updatedItem);
      }

      onChange(nextDocs);
      toast.success(t("steps.documents.uploadSuccess"));
    } catch (error) {
      const limitKey = uploadLimitKey(error);
      toast.error(limitKey ? documentsT(limitKey) : t("steps.documents.uploadError"));
    } finally {
      setLoadingDocId(null);
    }
  };

  const handlePledgeToggle = (docTypeId: string | number) => {
    const docTypeIdStr = String(docTypeId);
    const type = activeDocTypes.find((candidate) => String(candidate.id) === docTypeIdStr);
    if (type && !canPledge(type)) return;
    const nextDocs = [...documents];
    const existingIdx = nextDocs.findIndex(
      (d) => String(d.documentTypeId) === docTypeIdStr,
    );

    if (existingIdx >= 0) {
      const curr = nextDocs[existingIdx];
      const nextPledge = !curr.pledge;
      nextDocs[existingIdx] = {
        ...curr,
        pledge: nextPledge,
        uploaded: nextPledge ? false : curr.uploaded,
        fileName: nextPledge ? undefined : curr.fileName,
      };
    } else {
      nextDocs.push({
        documentTypeId: docTypeIdStr,
        uploaded: false,
        pledge: true,
      });
    }

    onChange(nextDocs);
  };

  const handlePledgeAll = () => {
    const pledged = activeDocTypes
      .filter(canPledge)
      .map((dt) => String(dt.id))
      .filter((id) => !documents.some((d) => String(d.documentTypeId) === id && d.uploaded));
    onChange([
      ...documents.filter((d) => !pledged.includes(String(d.documentTypeId))),
      ...pledged.map((id) => ({ documentTypeId: id, uploaded: false, pledge: true })),
    ]);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-foreground">
            {t("steps.documents.heading", { number: 8 })}
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            {t("steps.documents.description")}
          </p>
        </div>

        {offersPledge && (
          <button
            type="button"
            onClick={handlePledgeAll}
            // An upload in progress writes the list it started with: a pledge made meanwhile would be lost.
            disabled={loadingDocId !== null}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-primary px-4 text-xs font-bold text-primary hover:bg-primary/5 transition shrink-0"
          >
            {t("steps.documents.pledgeAll")}
          </button>
        )}
      </div>

      <AiConsentCard consent={consent} />

      {isLoadingTypes ? (
        <div className="flex items-center justify-center p-8">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      ) : activeDocTypes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-8 text-center space-y-2">
          <AlertCircle className="size-8 text-muted-foreground mx-auto" />
          <p className="font-bold text-foreground text-sm">
            {t("steps.documents.noTypesAvailable")}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            {/* On a phone every row is a card: the cells stack, so nothing is wider than the screen. */}
            <table className="block w-full text-start border-collapse text-sm md:table">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border bg-muted/30">
                  <th className="p-4 text-start font-bold text-muted-foreground w-1/2">
                    {t("steps.documents.documentName")}
                  </th>
                  <th className="p-4 text-start font-bold text-muted-foreground">
                    {commonT("status")}
                  </th>
                  {showPledgeColumn && (
                    <th className="p-4 text-center font-bold text-muted-foreground">
                      {t("steps.documents.pledgeOption")}
                    </th>
                  )}
                  <th className="p-4 text-end font-bold text-muted-foreground">
                    {t("steps.documents.action")}
                  </th>
                </tr>
              </thead>

              <tbody className="block divide-y divide-border md:table-row-group">
                {activeDocTypes.map((dt) => {
                  const docState = documents.find(
                    (d) => String(d.documentTypeId) === String(dt.id),
                  );
                  const isUploaded = !!docState?.uploaded;
                  const isPledged = !!docState?.pledge && canPledge(dt);
                  const isUploading = loadingDocId === dt.id;
                  const mandatory = isMandatoryCertificate(dt);

                  const displayName =
                    locale === "ar"
                      ? dt.display_name_ar || dt.name
                      : dt.display_name_en || dt.name;

                  return (
                    <tr
                      key={dt.id}
                      className="block py-2 hover:bg-muted/10 transition md:table-row md:py-0"
                    >
                      <td className="block px-4 py-2 md:table-cell md:p-4">
                        <div className="flex items-center gap-3">
                          <FileText className="size-5 text-primary shrink-0" />
                          <div>
                            <span className="font-bold text-foreground block">
                              {displayName}
                            </span>
                            {mandatory && (
                              <span data-testid="certificate-mandatory" className="text-xs font-semibold text-amber-700 block mt-0.5 dark:text-amber-300">
                                {t("steps.documents.certificateMandatory")}
                              </span>
                            )}
                            {docState?.fileName && (
                              <span className="text-xs text-muted-foreground block mt-0.5 font-mono">
                                {docState.fileName}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="block px-4 py-2 md:table-cell md:p-4">
                        {isUploaded ? (
                          <div className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-xs font-bold text-green-700 dark:bg-green-500/10 dark:text-green-300">
                            <Check className="size-3.5" />
                            {t("steps.documents.uploaded")}
                          </div>
                        ) : isPledged ? (
                          <div className="inline-flex items-center gap-1.5 rounded-full bg-yellow-50 px-2.5 py-1 text-xs font-bold text-yellow-700 border border-yellow-200 dark:bg-yellow-500/10 dark:text-yellow-300 dark:border-yellow-500/30">
                            <AlertCircle className="size-3.5" />
                            {t("steps.documents.pledgeToUpload")}
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground">
                            {isRequired(dt)
                              ? documentsT("required")
                              : t("steps.documents.optional")}
                          </div>
                        )}
                      </td>

                      {showPledgeColumn && (
                        <td className={`${isRequired(dt) ? "block" : "hidden"} px-4 py-2 md:table-cell md:p-4 md:text-center`}>
                          {mandatory ? (
                            <span className="text-xs font-medium text-muted-foreground">
                              {t("steps.documents.certificateNoPledge")}
                            </span>
                          ) : canPledge(dt) && !isUploaded ? (
                            <label className="inline-flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isPledged}
                                disabled={loadingDocId !== null}
                                onChange={() => handlePledgeToggle(dt.id)}
                                className="size-4 rounded text-primary border-border focus:ring-primary"
                              />
                              <span className="text-xs font-medium text-muted-foreground">
                                {t("steps.documents.uploadLater")}
                              </span>
                            </label>
                          ) : null}
                        </td>
                      )}

                      <td className="block px-4 py-2 md:table-cell md:p-4 md:text-end">
                        <input
                          ref={(el) => {
                            fileInputRefs.current[String(dt.id)] = el;
                          }}
                          type="file"
                          disabled={loadingDocId !== null}
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="hidden"
                          onChange={(e) => handleFileSelect(dt.id, e)}
                        />

                        <button
                          type="button"
                          disabled={loadingDocId !== null}
                          onClick={() =>
                            fileInputRefs.current[String(dt.id)]?.click()
                          }
                          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-bold transition disabled:opacity-50 ${
                            isUploaded
                              ? "bg-muted text-muted-foreground hover:bg-muted/80"
                              : "bg-primary text-primary-foreground hover:bg-primary/95"
                          }`}
                        >
                          {isUploading ? (
                            <>
                              <span className="size-3.5 rounded-full border border-primary-foreground border-t-transparent animate-spin" />
                              {t("steps.documents.uploading")}
                            </>
                          ) : (
                            <>
                              <Upload className="size-3.5" />
                              {isUploaded
                                ? t("steps.documents.replaceFile")
                                : t("steps.documents.uploadDocument")}
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pledge Banner Info */}
      {offersPledge && (
        <div className="flex gap-4 p-4 rounded-xl border border-yellow-100 bg-yellow-50/50 dark:border-yellow-500/30 dark:bg-yellow-500/10">
          <AlertCircle className="size-5 text-yellow-600 shrink-0 mt-0.5 dark:text-yellow-400" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-yellow-800 dark:text-yellow-300">
              {t("steps.documents.pledgeTitle")}
            </h4>
            <p className="text-xs text-yellow-700 leading-relaxed dark:text-yellow-300">
              {t("steps.documents.pledgeDescription")}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
