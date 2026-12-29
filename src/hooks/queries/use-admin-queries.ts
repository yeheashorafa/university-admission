import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/query-keys";
import {
  getAdminApplicationById,
  getAdminApplications,
  getAdminApplicationsPage,
  type AdminApplicationListParams,
  getAdminMasterCatalogPrograms,
  getAdminAdmissionCycles,
  createAdminAdmissionCycle,
  updateAdminAdmissionCycle,
  type AdminAdmissionCyclePayload,
  type AdminApplicationStatus,
} from "@/services/admin.service";
import {
  getEmployeeApplicationById,
  getEmployeeApplications,
  getEmployeeApplicationsPage,
  type EmployeeApplicationListParams,
  forwardApplicationToDepartment,
  acceptApplicationByEmployee,
  rejectApplicationByEmployee,
  requestApplicationRevision,
  confirmSecondaryRecord,
  editSecondaryRecord,
  returnSecondaryRecordToStudent,
  type SecondaryRecordEditPayload,
  type SecondaryRecordReturnField,
  verifyAiCheck,
  addEmployeeComment,
  updateEmployeeComment,
  deleteEmployeeComment,
  verifyDocumentByEmployee,
} from "@/services/employee.service";
import {
  getHeadApplicationById,
  getHeadApplications,
  getHeadApplicationsPage,
  type HeadApplicationListParams,
  acceptApplicationByHead,
  rejectApplicationByHead,
} from "@/services/department-head.service";


import { userRoles } from "@/constants/roles";
import { useCurrentAuth } from "@/hooks/use-current-auth";

type AdminApplicationsParams = {
  status?: AdminApplicationStatus;
  search?: string;
  faculty_id?: string | number;
  cycle_id?: string | number;
};

export function useStaffQueryGuard(allowedRoles: string[], extraCondition: boolean = true) {
  const { user, token, role, isHydrated } = useCurrentAuth();

  return Boolean(
    isHydrated &&
      token &&
      user &&
      role &&
      allowedRoles.includes(role) &&
      extraCondition
  );
}

export function useAdminApplicationsQuery(params?: AdminApplicationsParams) {
  const isEnabled = useStaffQueryGuard([userRoles.admin]);
  return useQuery({
    queryKey: queryKeys.admin.applications(params),
    queryFn: () => getAdminApplications(params),
    enabled: isEnabled,
    retry: false,
  });
}

export function useAdminApplicationsPageQuery(params?: AdminApplicationListParams) {
  const isEnabled = useStaffQueryGuard([userRoles.admin]);
  return useQuery({
    queryKey: queryKeys.admin.applicationsPage(params),
    queryFn: () => getAdminApplicationsPage(params),
    enabled: isEnabled,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useAdminApplicationDetailsQuery(applicationId: string | number) {
  const { role } = useCurrentAuth();
  const isEnabled = useStaffQueryGuard(
    [userRoles.admin, userRoles.admissionDean, userRoles.admissionEmployee, userRoles.departmentHead],
    Boolean(applicationId)
  );

  return useQuery({
    queryKey: queryKeys.admin.applicationDetails(applicationId),
    queryFn: async () => {
      if (role === userRoles.admissionEmployee) {
        return getEmployeeApplicationById(applicationId);
      }
      if (role === userRoles.departmentHead) {
        return getHeadApplicationById(applicationId);
      }
      return getAdminApplicationById(applicationId);
    },
    enabled: isEnabled,
    retry: false,
  });
}

export function useEmployeeApplicationsQuery(params?: { status?: string; search?: string; include?: string; unconfirmed_secondary_record?: 1 }) {
  const isEnabled = useStaffQueryGuard([userRoles.admissionEmployee]);
  return useQuery({
    queryKey: queryKeys.employee.applications(params),
    queryFn: () => getEmployeeApplications(params),
    enabled: isEnabled,
    retry: false,
  });
}

export function useEmployeeApplicationsPageQuery(params?: EmployeeApplicationListParams) {
  const isEnabled = useStaffQueryGuard([userRoles.admissionEmployee]);
  return useQuery({
    queryKey: queryKeys.employee.applicationsPage(params),
    queryFn: () => getEmployeeApplicationsPage(params),
    enabled: isEnabled,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useEmployeeApplicationDetailQuery(id: string | number) {
  const isEnabled = useStaffQueryGuard([userRoles.admissionEmployee], Boolean(id));
  return useQuery({
    queryKey: queryKeys.employee.applicationDetail(id),
    queryFn: () => getEmployeeApplicationById(id),
    enabled: isEnabled,
    retry: false,
  });
}

export function useHeadApplicationsQuery(params?: { status?: string; search?: string }) {
  const isEnabled = useStaffQueryGuard([userRoles.departmentHead]);
  return useQuery({
    queryKey: queryKeys.departmentHead.applications(params),
    queryFn: () => getHeadApplications(params),
    enabled: isEnabled,
    retry: false,
  });
}

export function useHeadApplicationsPageQuery(params?: HeadApplicationListParams) {
  const isEnabled = useStaffQueryGuard([userRoles.departmentHead]);
  return useQuery({
    queryKey: queryKeys.departmentHead.applicationsPage(params),
    queryFn: () => getHeadApplicationsPage(params),
    enabled: isEnabled,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useHeadApplicationDetailQuery(id: string | number) {
  const isEnabled = useStaffQueryGuard([userRoles.departmentHead], Boolean(id));
  return useQuery({
    queryKey: queryKeys.departmentHead.applicationDetail(id),
    queryFn: () => getHeadApplicationById(id),
    enabled: isEnabled,
    retry: false,
  });
}

// Operational Mutations with Query Invalidation
export function useEmployeeWorkflowMutations() {
  const queryClient = useQueryClient();

  /**
   * Marks the workflow queries as stale. With `refetchActive: false` nothing is asked from the server now: the page
   * that is open keeps what it has and the lists refresh when they are opened again.
   */
  const invalidateAllWorkflowQueries = (applicationId?: string | number, { refetchActive = true } = {}) => {
    const options = { refetchType: refetchActive ? ("active" as const) : ("none" as const) };
    queryClient.invalidateQueries({ queryKey: ["admin", "applications"], ...options });
    queryClient.invalidateQueries({ queryKey: ["employee"], ...options });
    queryClient.invalidateQueries({ queryKey: ["departmentHead"], ...options });
    queryClient.invalidateQueries({ queryKey: ["documentVerification"], ...options });
    if (applicationId) {
      queryClient.invalidateQueries({
        queryKey: queryKeys.admin.applicationDetails(applicationId),
        ...options,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.employee.applicationDetail(applicationId),
        ...options,
      });
    }
  };

  const forwardMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string | number; reason: string }) =>
      forwardApplicationToDepartment(id, reason),
    // The application now belongs to the department head: asking for its details again would answer 403
    // and send the employee to the unauthorized page, so nothing is refetched while the page is open.
    onSuccess: (_, variables) => invalidateAllWorkflowQueries(variables.id, { refetchActive: false }),
  });

  const acceptMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string | number; reason: string }) =>
      acceptApplicationByEmployee(id, reason),
    onSuccess: (_, variables) => invalidateAllWorkflowQueries(variables.id),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string | number; reason: string }) =>
      rejectApplicationByEmployee(id, reason),
    onSuccess: (_, variables) => invalidateAllWorkflowQueries(variables.id),
  });

  const requestRevisionMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string | number; reason: string }) =>
      requestApplicationRevision(id, reason),
    onSuccess: (_, variables) => invalidateAllWorkflowQueries(variables.id),
  });

  const confirmSecondaryRecordMutation = useMutation({
    mutationFn: ({ id, documentId }: { id: string | number; documentId?: string | number }) =>
      confirmSecondaryRecord(id, documentId),
    onSuccess: (_, variables) => invalidateAllWorkflowQueries(variables.id),
  });

  const editSecondaryRecordMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string | number; payload: SecondaryRecordEditPayload }) =>
      editSecondaryRecord(id, payload),
    onSuccess: (_, variables) => invalidateAllWorkflowQueries(variables.id),
  });

  const returnSecondaryRecordMutation = useMutation({
    mutationFn: ({ id, fields, reason }: { id: string | number; fields: SecondaryRecordReturnField[]; reason: string }) =>
      returnSecondaryRecordToStudent(id, fields, reason),
    onSuccess: (_, variables) => invalidateAllWorkflowQueries(variables.id),
  });

  const verifyAiMutation = useMutation({
    mutationFn: ({ id, notes }: { id: string | number; notes?: string }) =>
      verifyAiCheck(id, notes),
    // A passing score can forward the application, and then it is no longer the employee's to ask for.
    onSuccess: (application, variables) =>
      invalidateAllWorkflowQueries(variables.id, {
        refetchActive: application.status !== "forwarded_to_department_head",
      }),
  });

  const verifyDocumentMutation = useMutation({
    mutationFn: ({
      documentId,
      status,
      reviewNotes,
    }: {
      documentId: string | number;
      status: "verified" | "rejected";
      reviewNotes?: string;
    }) => verifyDocumentByEmployee(documentId, status, reviewNotes),
    onSuccess: () => invalidateAllWorkflowQueries(),
  });

  const addCommentMutation = useMutation({
    mutationFn: ({ id, comment }: { id: string | number; comment: string }) =>
      addEmployeeComment(id, comment),
    onSuccess: (_, variables) => invalidateAllWorkflowQueries(variables.id),
  });

  const updateCommentMutation = useMutation({
    mutationFn: ({
      id,
      commentId,
      comment,
    }: {
      id: string | number;
      commentId: string | number;
      comment: string;
    }) => updateEmployeeComment(id, commentId, comment),
    onSuccess: (_, variables) => invalidateAllWorkflowQueries(variables.id),
  });

  const deleteCommentMutation = useMutation({
    mutationFn: ({
      id,
      commentId,
    }: {
      id: string | number;
      commentId: string | number;
    }) => deleteEmployeeComment(id, commentId),
    onSuccess: (_, variables) => invalidateAllWorkflowQueries(variables.id),
  });

  return {
    forwardMutation,
    acceptMutation,
    rejectMutation,
    requestRevisionMutation,
    confirmSecondaryRecordMutation,
    editSecondaryRecordMutation,
    returnSecondaryRecordMutation,
    verifyAiMutation,
    verifyDocumentMutation,
    addCommentMutation,
    updateCommentMutation,
    deleteCommentMutation,
  };
}

export function useHeadWorkflowMutations() {
  const queryClient = useQueryClient();

  const invalidateAllWorkflowQueries = (applicationId?: string | number) => {
    queryClient.invalidateQueries({ queryKey: ["admin", "applications"] });
    queryClient.invalidateQueries({ queryKey: ["employee"] });
    queryClient.invalidateQueries({ queryKey: ["departmentHead"] });
    queryClient.invalidateQueries({ queryKey: ["documentVerification"] });
    if (applicationId) {
      queryClient.invalidateQueries({
        queryKey: queryKeys.admin.applicationDetails(applicationId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.departmentHead.applicationDetail(applicationId),
      });
    }
  };

  const acceptMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string | number; reason: string }) =>
      acceptApplicationByHead(id, reason),
    onSuccess: (_, variables) => invalidateAllWorkflowQueries(variables.id),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string | number; reason: string }) =>
      rejectApplicationByHead(id, reason),
    onSuccess: (_, variables) => invalidateAllWorkflowQueries(variables.id),
  });

  return {
    acceptMutation,
    rejectMutation,
  };
}

export function useAdminMasterCatalogProgramsQuery() {
  const isEnabled = useStaffQueryGuard([userRoles.admin, userRoles.admissionDean]);
  return useQuery({
    queryKey: ["admin", "programs"],
    queryFn: getAdminMasterCatalogPrograms,
    enabled: isEnabled,
    retry: false,
  });
}

export function useAdminAdmissionCyclesQuery() {
  const isEnabled = useStaffQueryGuard([userRoles.admin, userRoles.admissionDean]);
  return useQuery({
    queryKey: ["admin", "admissionCycles"],
    queryFn: getAdminAdmissionCycles,
    enabled: isEnabled,
    retry: false,
  });
}

export function useCreateAdmissionCycleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdminAdmissionCyclePayload) =>
      createAdminAdmissionCycle(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "admissionCycles"] });
    },
  });
}

export function useUpdateAdmissionCycleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string | number;
      payload: Partial<AdminAdmissionCyclePayload>;
    }) => updateAdminAdmissionCycle(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "admissionCycles"] });
    },
  });
}
