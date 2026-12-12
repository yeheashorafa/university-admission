"use client";

import {
  selectIsAuthenticated,
  selectIsLoading,
  selectRole,
  useAuthStore,
} from "@/stores/auth.store";
import { isAdminRole, isStudentRole } from "@/lib/auth-helpers";

export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const status = useAuthStore((state) => state.status);
  const role = useAuthStore(selectRole);
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  const isLoading = useAuthStore(selectIsLoading);

  return {
    user,
    token,
    status,
    role,
    isAuthenticated,
    isLoading,
    isAdmin: isAdminRole(role),
    isStudent: isStudentRole(role),
  };
}