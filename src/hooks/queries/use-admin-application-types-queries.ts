"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/query-keys";
import {
  deleteAdminApplicationType,
  getAdminApplicationTypesPage,
  type AdminCatalogListParams,
  updateAdminApplicationType,
  type AdminApplicationTypePayload,
} from "@/services/admin.service";
import { selectRole, useAuthStore } from "@/stores/auth.store";
import { isAdminRole } from "@/constants/roles";

export function useAdminApplicationTypesQuery(params?: AdminCatalogListParams) {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const role = useAuthStore(selectRole);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  const isEnabled = Boolean(hasHydrated && token && user && isAdminRole(role));

  return useQuery({
    queryKey: queryKeys.admin.applicationTypesPage(params),
    queryFn: () => getAdminApplicationTypesPage(params),
    enabled: isEnabled,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useUpdateAdminApplicationTypeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      applicationTypeId,
      payload,
    }: {
      applicationTypeId: string | number;
      payload: Partial<AdminApplicationTypePayload>;
    }) => updateAdminApplicationType(applicationTypeId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.admin.applicationTypes(),
      });
    },
  });
}

export function useDeleteAdminApplicationTypeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (applicationTypeId: string | number) =>
      deleteAdminApplicationType(applicationTypeId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.admin.applicationTypes(),
      });
    },
  });
}
