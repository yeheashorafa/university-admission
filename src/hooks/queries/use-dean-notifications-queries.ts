import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import { queryKeys } from "@/constants/query-keys";
import {
  getDeanNotifications,
  markDeanNotificationAsRead,
  markAllDeanNotificationsAsRead,
  deleteDeanNotification,
} from "@/services/dean-notifications.service";

export function useDeanNotificationsQuery(options?: { enabled?: boolean }) {
  const { user, token, role, isHydrated } = useCurrentAuth();

  const isDean = role === "admission_dean";
  const isEnabled =
    Boolean(isHydrated && token && user && isDean) && (options?.enabled ?? true);

  return useQuery({
    queryKey: queryKeys.admissionDean.notifications,
    queryFn: getDeanNotifications,
    enabled: isEnabled,
    retry: false,
  });
}

export function useMarkDeanNotificationAsReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) => markDeanNotificationAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admissionDean.notifications });
    },
  });
}

export function useMarkAllDeanNotificationsAsReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markAllDeanNotificationsAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admissionDean.notifications });
    },
  });
}

export function useDeleteDeanNotificationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) => deleteDeanNotification(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admissionDean.notifications });
    },
  });
}
