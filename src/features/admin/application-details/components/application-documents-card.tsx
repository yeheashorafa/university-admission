"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ExternalLink, FileText, Loader2 } from "lucide-react";
import { getDocumentTypeName, type RawBackendDocument } from "@/features/admin/document-verification/utils/document-verification-filter";
import { formatDateTime } from "@/lib/utils/application-formatters";
import { getStaffDocumentFileUrl } from "@/services/employee.service";

export type ApplicationDocument = RawBackendDocument & {
  /** Original file name, when the API provides it. */
  original_name?: string;
  file_name?: string;
};

const KNOWN_STATUSES = new Set(["pending", "uploaded", "verified", "rejected", "reupload_requested"]);

/** The documents the details response carries, whichever key the role's endpoint uses. */
export function readApplicationDocuments(application: unknown): ApplicationDocument[] {
  const app = (application ?? {}) as Record<string, unknown>;
  const list = app.uploaded_documents ?? app.documents;
  return Array.isArray(list) ? (list as ApplicationDocument[]) : [];
}

function fileNameOf(doc: ApplicationDocument): string | undefined {
  const name = doc.original_name || doc.file_name;
  return typeof name === "string" && name.trim() ? name.trim() : undefined;
}

type ApplicationDocumentsCardProps = {
  documents: ApplicationDocument[];
  isLoading?: boolean;
  isError?: boolean;
};

export function ApplicationDocumentsCard({ documents, isLoading, isError }: ApplicationDocumentsCardProps) {
  const t = useTranslations("admin.applicationDetails.documentsSection");
  const locale = useLocale();

  return (
    <section
      data-testid="application-documents"
      className="rounded-[28px] border border-border bg-card p-6 shadow-[0px_12px_35px_rgba(118,188,33,0.07)]"
    >
      <h2 className="mb-5 text-xl font-bold text-primary">{t("title")}</h2>

      {isLoading ? (
        <p role="status" className="flex items-center gap-3 text-sm font-bold text-muted-foreground">
          <Loader2 className="size-5 animate-spin text-primary" />
          {t("loading")}
        </p>
      ) : isError ? (
        <p role="alert" className="rounded-[18px] border border-destructive/30 bg-destructive/10 p-4 text-sm font-bold text-destructive">
          {t("error")}
        </p>
      ) : documents.length === 0 ? (
        <p className="rounded-[18px] border border-border bg-background p-4 text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {documents.map((doc) => (
            <DocumentRow key={String(doc.id)} doc={doc} locale={locale} />
          ))}
        </ul>
      )}
    </section>
  );
}

function DocumentRow({ doc, locale }: { doc: ApplicationDocument; locale: string }) {
  const t = useTranslations("admin.applicationDetails.documentsSection");
  const [isOpening, setIsOpening] = useState(false);
  const [openFailed, setOpenFailed] = useState(false);

  const typeName = getDocumentTypeName(doc, locale);
  const name = fileNameOf(doc) ?? typeName ?? t("unnamed", { id: String(doc.id) });
  const status = typeof doc.status === "string" && KNOWN_STATUSES.has(doc.status) ? doc.status : "unknown";
  const uploadedAt = doc.created_at || doc.uploadedAt;

  async function openDocument() {
    setIsOpening(true);
    setOpenFailed(false);
    // The tab is opened first, from the click, so the browser does not treat it as a popup.
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    try {
      // The API answers with a temporary signed link that needs no headers.
      const url = await getStaffDocumentFileUrl(doc.id);
      if (tab) tab.location.href = url;
      else window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      tab?.close();
      setOpenFailed(true);
    } finally {
      setIsOpening(false);
    }
  }

  return (
    <li className="flex flex-col gap-4 rounded-[18px] border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-[14px] bg-primary/10 text-primary">
          <FileText className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="break-words font-bold text-foreground">{name}</p>
          <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <div className="flex gap-1">
              <dt>{t("type")}:</dt>
              <dd className="font-bold text-foreground">{typeName ?? "—"}</dd>
            </div>
            <div className="flex gap-1">
              <dt>{t("status")}:</dt>
              <dd className="font-bold text-foreground">{t(`statuses.${status}`)}</dd>
            </div>
            <div className="flex gap-1">
              <dt>{t("uploadedAt")}:</dt>
              <dd className="font-bold text-foreground">{formatDateTime(uploadedAt, locale)}</dd>
            </div>
          </dl>
          {openFailed && (
            <p role="alert" className="mt-2 text-sm font-bold text-destructive">
              {t("openError")}
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => void openDocument()}
        disabled={isOpening}
        aria-label={t("viewLabel", { name })}
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-bold text-primary transition hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isOpening ? <Loader2 className="size-4 animate-spin" /> : <ExternalLink className="size-4" />}
        {isOpening ? t("opening") : t("view")}
      </button>
    </li>
  );
}
