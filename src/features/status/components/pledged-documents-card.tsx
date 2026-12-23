"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { uploadLimitKey } from "@/lib/upload-limits";
import { useDocumentTypesQuery } from "@/hooks/queries/use-public-catalog-queries";
import { attachDocumentToApplication, uploadDocument } from "@/services/documents.service";
import { documentTypeLabel } from "@/features/application/utils/enum-labels";

type PledgedDocumentsCardProps = {
  applicationId: string | number;
  documentTypeIds: string[];
  onUploaded: () => void;
};

export function PledgedDocumentsCard({ applicationId, documentTypeIds, onUploaded }: PledgedDocumentsCardProps) {
  const locale = useLocale();
  const t = useTranslations("studentStatusWorkflow.pledgedDocuments");
  const documentsT = useTranslations("documents");
  const { data: documentTypes } = useDocumentTypesQuery();
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});

  const upload = async (typeId: string, file: File | undefined) => {
    if (!file) return;
    setUploadingId(typeId);
    try {
      const document = await uploadDocument({ file, document_type_id: typeId });
      await attachDocumentToApplication(applicationId, document.id);
      toast.success(t("uploaded"));
      onUploaded();
    } catch (error) {
      const limitKey = uploadLimitKey(error);
      toast.error(limitKey ? documentsT(limitKey) : t("failed"));
    } finally {
      setUploadingId(null);
    }
  };

  if (documentTypeIds.length === 0) return null;

  return (
    <section data-testid="pledged-documents" className="space-y-3 rounded-2xl border border-amber-300/60 bg-amber-50/40 p-5 dark:border-amber-500/30 dark:bg-amber-500/10">
      <h2 className="text-base font-bold text-foreground">{t("title")}</h2>
      <p className="text-xs leading-5 text-muted-foreground">{t("hint")}</p>
      <ul className="space-y-2">
        {documentTypeIds.map((typeId) => (
          <li key={typeId} className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-bold text-foreground">
              {documentTypeLabel(typeId, documentTypes, locale, t("document"))}
            </span>
            <input
              ref={(element) => {
                inputs.current[typeId] = element;
              }}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              disabled={uploadingId !== null}
              onChange={(event) => {
                const file = event.target.files?.[0];
                // The File is kept; the field is emptied so that choosing the same file again fires a change.
                event.target.value = "";
                void upload(typeId, file);
              }}
            />
            <button
              type="button"
              disabled={uploadingId !== null}
              onClick={() => inputs.current[typeId]?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground disabled:opacity-50"
            >
              {uploadingId === typeId ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
              {t("upload")}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
