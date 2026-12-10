"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/query-keys";
import type { UserRole } from "@/services/auth.service";
import {
  createAdminUser,
  getAdminUsers,
  updateAdminUser,
  type AdminUserPayload,
} from "@/services/admin-users.service";

import { useCurrentAuth } from "@/hooks/use-current-auth";
import { isSuperAdmin } from "@/constants/roles";

type AdminUsersParams = {
  page?: number;
  per_page?: number;
  search?: string;
  role?: UserRole;
  status?: "active" | "inactive";
};

export function useAdminUsersQuery(params?: AdminUsersParams) {
  const { isHydrated, token, user, role } = useCurrentAuth();

  const isEnabled = Boolean(isHydrated && token && user && isSuperAdmin(role));

  return useQuery({
    queryKey: queryKeys.admin.users(params),
    queryFn: () => getAdminUsers(params),
    enabled: isEnabled,
    retry: false,
    placeholderData: keepPreviousData,
  });
}

export function useCreateAdminUserMutation() {
  const queryClient = useQueryClient();
  const { role } = useCurrentAuth();

  return useMutation({
    mutationFn: (payload: AdminUserPayload) => {
      if (!isSuperAdmin(role)) {
        throw new Error("Unauthorized: Only super administrators can create users.");
      }
      return createAdminUser(payload);
    },
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: ["admin", "users"],
      });
    },
  });
}

export function useUpdateAdminUserMutation() {
  const queryClient = useQueryClient();
  const { role } = useCurrentAuth();

  return useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string;
      payload: Partial<AdminUserPayload>;
    }) => {
      if (!isSuperAdmin(role)) {
        throw new Error("Unauthorized: Only super administrators can update users.");
      }
      return updateAdminUser(userId, payload);
    },
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: ["admin", "users"],
      });
    },
  });
}
