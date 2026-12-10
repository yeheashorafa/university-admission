"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/query-keys";
import {
  deleteDocument,
  getMyDocuments,
  uploadDocument,
} from "@/services/documents.service";

import { useCurrentAuth } from "@/hooks/use-current-auth";
import { useMyApplicationQuery } from "@/hooks/queries/use-application-queries";

const DOCUMENT_EDITABLE_STATUSES = new Set(["draft", "returned_for_revision"]);

/**
 * Documents (required and optional) can only be deleted while the application is
 * still editable. Once it has been submitted the backend rejects deletions, so the
 * delete controls are hidden. With no application yet there is nothing locked.
 */
export function useCanDeleteDocuments(): boolean {
  const { data: application, isLoading } = useMyApplicationQuery();
  if (isLoading) return false;
  if (!application) return true;
  return DOCUMENT_EDITABLE_STATUSES.has(application.status);
}

export function useMyDocumentsQuery() {
  const { token, role, isHydrated } = useCurrentAuth();

  const isEnabled = Boolean(isHydrated && token && role === "student");

  return useQuery({
    queryKey: queryKeys.documents.myDocuments,
    queryFn: getMyDocuments,
    enabled: isEnabled,
    retry: false,
  });
}

export function useUploadDocumentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      documentType,
      file,
    }: {
      documentType: string;
      file: File;
    }) => uploadDocument(documentType, file),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.documents.myDocuments,
      });
    },
  });
}

export function useDeleteDocumentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (documentId: string) => deleteDocument(documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.documents.myDocuments,
      });
    },
  });
}