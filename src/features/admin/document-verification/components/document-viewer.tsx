"use client";

import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { FileText, Loader2 } from "lucide-react";
import { getEmployeeDocumentFileUrl } from "@/services/employee.service";
import type { VerificationQueueItem } from "../data/document-verification.data";

type DocumentViewerProps = {
  item: VerificationQueueItem;
};

export function DocumentViewer({ item }: DocumentViewerProps) {
  const t = useTranslations("admin");
  const { data: fileUrl, isFetching } = useQuery({
    queryKey: ["employee", "document-file", item.downloadUrl],
    queryFn: () => getEmployeeDocumentFileUrl(item.downloadUrl as string),
    enabled: Boolean(item.downloadUrl),
    // The link lives for 15 minutes; never hand out one that is about to expire.
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 10,
    retry: false,
  });
  // The signed link ends in a query string, so the type is read from its path.
  const isPdf = fileUrl ? new URL(fileUrl, "http://localhost").pathname.toLowerCase().endsWith(".pdf") : false;

  return (
    <div className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
        <FileText className="size-5 text-secondary" />
        {t("documentVerification.uploadedDocument")}
      </h3>

      {fileUrl ? (
        <div className="relative flex min-h-[460px] w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
          {isPdf ? (
            <iframe src={fileUrl} className="h-full w-full min-h-[460px]" title={item.fileName} />
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fileUrl} alt={item.fileName} className="max-h-full max-w-full object-contain" />
            </>
          )}
        </div>
      ) : (
        <div className="relative flex min-h-[460px] flex-col items-center justify-center overflow-hidden rounded-xl border border-border bg-muted p-6 text-center">
          {isFetching ? (
            <Loader2 className="size-8 animate-spin text-primary" />
          ) : (
            <>
              <FileText className="mb-4 size-10 text-muted-foreground" />
              <p className="text-sm font-bold text-foreground">{t("states.documentVerification.previewUnavailable")}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}