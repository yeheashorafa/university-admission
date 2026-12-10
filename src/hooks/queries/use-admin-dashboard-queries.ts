"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/query-keys";
import { userRoles } from "@/constants/roles";
import { getAdminDashboard } from "@/services/admin-dashboard.service";
import { useStaffQueryGuard } from "./use-admin-queries";

export function useAdminDashboardQuery() {
  const isEnabled = useStaffQueryGuard([userRoles.admin]);

  return useQuery({
    queryKey: queryKeys.admin.adminDashboard,
    queryFn: getAdminDashboard,
    enabled: isEnabled,
    staleTime: 60_000,
    retry: false,
  });
}
