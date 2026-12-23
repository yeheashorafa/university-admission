/* eslint-disable @next/next/no-img-element */
"use client";

import { useTranslations } from "next-intl";
import { useState, useRef } from "react";
import { Camera, Upload, Check, AlertCircle } from "lucide-react";
import { useDocumentTypesQuery } from "@/hooks/queries/use-public-catalog-queries";
import {
  uploadDocument,
  attachDocumentToApplication,
} from "@/services/documents.service";
import { toast } from "sonner";
import { uploadLimitKey } from "@/lib/upload-limits";
import { useStudentAiConsent } from "@/hooks/queries/use-ai-consent-queries";
import { AiConsentCard } from "../ai-consent-card";
import { isPhotoDocumentType } from "../../utils/wizard-hydration";

type PhotoStepProps = {
  photoUrl: string | null;
  onChange: (url: string | null) => void;
  applicationId?: string | number | null;
};

export function PhotoStep({
  photoUrl,
  onChange,
  applicationId,
}: PhotoStepProps) {
  const t = useTranslations("application");
  const documentsT = useTranslations("documents");
  const consent = useStudentAiConsent();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: documentTypes } = useDocumentTypesQuery();

  const photoDocType = documentTypes?.find(isPhotoDocumentType);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // The File is kept; the field is emptied so that choosing the same file again fires a change.
    e.target.value = "";
    if (!file) return;

    if (!photoDocType) {
      toast.error(t("steps.photo.documentTypeUnavailable"));
      return;
    }

    setIsUploading(true);
    try {
      const doc = await uploadDocument({
        file,
        document_type_id: photoDocType.id,
        notes: "Personal Photo",
      });
      const uploadedDocId = doc.id ?? (doc as { id?: string | number }).id;

      if (applicationId && uploadedDocId) {
        await attachDocumentToApplication(applicationId, uploadedDocId);
      }

      onChange(doc.fileUrl || URL.createObjectURL(file));
      toast.success(t("steps.photo.uploadSuccess"));
    } catch (error) {
      const limitKey = uploadLimitKey(error);
      toast.error(limitKey ? documentsT(limitKey) : t("steps.photo.uploadError"));
    } finally {
      setIsUploading(false);
    }
  };

  const handleClear = () => {
    onChange(null);
  };

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl font-bold text-foreground">
          {t("steps.photo.heading", { number: 7 })}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          {t("steps.photo.description")}
        </p>
      </div>

      {!photoDocType && (
        <div className="flex items-center gap-3 p-4 rounded-xl border border-destructive/40 bg-destructive/5 text-foreground text-xs font-bold shadow-sm">
          <AlertCircle className="size-5 shrink-0 text-destructive" />
          <span>{t("steps.photo.documentTypeUnavailable")}</span>
        </div>
      )}

      <AiConsentCard consent={consent} />

      <div className="grid gap-8 md:grid-cols-12 md:items-start">
        {/* Instructions */}
        <div className="space-y-4 md:col-span-7 bg-muted/40 p-6 rounded-2xl border border-border">
          <h4 className="font-bold text-foreground flex items-center gap-2">
            <AlertCircle className="size-5 text-primary shrink-0" />
            {t("steps.photo.guidelinesTitle")}
          </h4>

          <ul className="space-y-2.5 text-sm text-muted-foreground list-disc ps-5 leading-relaxed">
            <li>{t("steps.photo.guidelines.clear")}</li>
            <li>{t("steps.photo.guidelines.background")}</li>
            <li>{t("steps.photo.guidelines.face")}</li>
            <li>{t("steps.photo.guidelines.fileSize")}</li>
          </ul>
        </div>

        {/* Upload Box */}
        <div className="md:col-span-5 flex flex-col items-center justify-center p-6 border border-border bg-card rounded-2xl shadow-sm space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            disabled={isUploading}
            accept="image/jpeg,image/png"
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="relative size-32 rounded-full border-4 border-muted bg-muted/20 overflow-hidden flex items-center justify-center">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt="Student Avatar"
                className="size-full object-cover"
              />
            ) : (
              <Camera className="size-12 text-muted-foreground" />
            )}
          </div>

          <div className="w-full space-y-2">
            {!photoUrl ? (
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground font-bold hover:bg-primary/95 transition disabled:opacity-50"
              >
                {isUploading ? (
                  <>
                    <span className="size-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" />
                    {t("steps.photo.uploading")}
                  </>
                ) : (
                  <>
                    <Upload className="size-4" />
                    {t("steps.photo.selectPhoto")}
                  </>
                )}
              </button>
            ) : (
              <div className="space-y-2 w-full">
                <div className="h-11 rounded-xl bg-green-50 border border-green-200 text-green-700 flex items-center justify-center gap-2 text-sm font-bold dark:bg-green-500/10 dark:border-green-500/30 dark:text-green-300">
                  <Check className="size-5" />
                  {t("steps.photo.photoSelected")}
                </div>

                <button
                  type="button"
                  onClick={handleClear}
                  className="w-full h-10 text-xs font-bold text-red-500 hover:underline"
                >
                  {t("steps.photo.deleteOrChange")}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
