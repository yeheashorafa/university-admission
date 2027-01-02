"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getDeanFacultiesReport,
  getDeanFacultyReport,
  getDeanGenderReport,
  getDeanRegistrationReport,
  getDeanReportAcceptanceRate,
  getDeanReportByFaculty,
  getDeanReportByProgram,
  getDeanReportByStatus,
  getDeanReportTimeInStatus,
  getDeanReportUploadVolume,
  getDeanStalledReport,
} from "@/services/dean-reports.service";
import type { ReportDateRange } from "@/services/admin-reports.service";
import type {
  AcceptanceRateReport,
  ReportDateCount,
  ReportLabelCount,
  ReportTimeInStatus,
} from "@/services/admin-reports.service";
import { useCurrentAuth } from "@/hooks/use-current-auth";
import { isAdmissionDean } from "@/constants/roles";

export type DeanReportsData = {
  byStatus: ReportLabelCount[] | null;
  byFaculty: ReportLabelCount[] | null;
  byProgram: ReportLabelCount[] | null;
  timeInStatus: ReportTimeInStatus[] | null;
  uploadVolume: ReportDateCount[] | null;
  acceptanceRate: AcceptanceRateReport | null;
};

export function useDeanReportsQuery(range?: ReportDateRange) {
  const { user, token, role, isHydrated } = useCurrentAuth();

  const isEnabled = Boolean(isHydrated && token && user && isAdmissionDean(role));

  return useQuery({
    queryKey: ["admissionDean", "reports", range?.from ?? "all", range?.to ?? "all"],
    queryFn: async (): Promise<DeanReportsData> => {
      const results = await Promise.allSettled([
        getDeanReportByStatus(range),
        getDeanReportByFaculty(range),
        getDeanReportByProgram(range),
        getDeanReportTimeInStatus(range),
        getDeanReportUploadVolume(range),
        getDeanReportAcceptanceRate(range),
      ]);

      const safeValue = <T>(res: PromiseSettledResult<T>, fallback: T): T => {
        if (res.status === "fulfilled") return res.value;
        console.error("Dean report endpoint failed:", res.reason);
        return fallback;
      };

      return {
        byStatus: safeValue(results[0], null),
        byFaculty: safeValue(results[1], null),
        byProgram: safeValue(results[2], null),
        timeInStatus: safeValue(results[3], null),
        uploadVolume: safeValue(results[4], null),
        acceptanceRate: safeValue(results[5], null),
      };
    },
    enabled: isEnabled,
    retry: false,
  });
}

export function useDeanRegistrationQuery() {
  const { user, token, role, isHydrated } = useCurrentAuth();

  return useQuery({
    queryKey: ["admissionDean", "registration"],
    queryFn: getDeanRegistrationReport,
    enabled: Boolean(isHydrated && token && user && isAdmissionDean(role)),
    retry: false,
  });
}

function useIsDean() {
  const { user, token, role, isHydrated } = useCurrentAuth();
  return Boolean(isHydrated && token && user && isAdmissionDean(role));
}

export const deanFacultiesQueryKey = ["admissionDean", "faculties"] as const;
export const deanFacultyQueryKey = (facultyId: string) => ["admissionDean", "faculty", facultyId] as const;
export const deanStalledQueryKey = ["admissionDean", "stalled"] as const;
export const deanGenderQueryKey = ["admissionDean", "gender"] as const;

export function useDeanFacultiesQuery() {
  return useQuery({
    queryKey: deanFacultiesQueryKey,
    queryFn: getDeanFacultiesReport,
    enabled: useIsDean(),
    retry: false,
  });
}

export function useDeanFacultyQuery(facultyId: string) {
  return useQuery({
    queryKey: deanFacultyQueryKey(facultyId),
    queryFn: () => getDeanFacultyReport(facultyId),
    enabled: useIsDean() && /^[0-9]+$/.test(facultyId),
    retry: false,
  });
}

export function useDeanStalledQuery() {
  return useQuery({
    queryKey: deanStalledQueryKey,
    queryFn: getDeanStalledReport,
    enabled: useIsDean(),
    retry: false,
  });
}

/** Null when the server has no gender report yet (404): the gender card is hidden, not an error. */
export function useDeanGenderQuery() {
  return useQuery({
    queryKey: deanGenderQueryKey,
    queryFn: getDeanGenderReport,
    enabled: useIsDean(),
    retry: false,
  });
}
