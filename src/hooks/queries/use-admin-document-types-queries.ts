"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/query-keys";
import {
  createAdminDocumentType,
  deleteAdminDocumentType,
  getAdminDocumentTypes,
  updateAdminDocumentType,
  type AdminDocumentTypePayload,
} from "@/services/admin.service";
import { userRoles } from "@/constants/roles";
import { useStaffQueryGuard } from "./use-admin-queries";

export function useAdminDocumentTypesQuery() {
  const isEnabled = useStaffQueryGuard([userRoles.admin]);

  return useQuery({
    queryKey: queryKeys.admin.documentTypes(),
    queryFn: getAdminDocumentTypes,
    enabled: isEnabled,
    retry: false,
  });
}

export function useCreateAdminDocumentTypeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AdminDocumentTypePayload) =>
      createAdminDocumentType(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.documentTypes() });
    },
  });
}

export function useUpdateAdminDocumentTypeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      documentTypeId,
      payload,
    }: {
      documentTypeId: string | number;
      payload: Partial<AdminDocumentTypePayload>;
    }) => updateAdminDocumentType(documentTypeId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.documentTypes() });
    },
  });
}

export function useDeleteAdminDocumentTypeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (documentTypeId: string | number) =>
      deleteAdminDocumentType(documentTypeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.documentTypes() });
    },
  });
}
