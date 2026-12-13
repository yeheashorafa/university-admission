import { apiClient, extractArray, extractResource } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { getAcceptanceRateReport } from "@/services/admin-reports.service";
import type {
  ReportDateCount,
  ReportDateRange,
  ReportLabelCount,
  ReportTimeInStatus,
} from "@/services/admin-reports.service";

function buildParams(range?: ReportDateRange) {
  const params: Record<string, string> = {};
  if (range?.from) params.from = range.from;
  if (range?.to) params.to = range.to;
  return params;
}

export async function getDeanReportByStatus(
  range?: ReportDateRange
): Promise<ReportLabelCount[]> {
  const response = await apiClient.get<
    ReportLabelCount[] | { data: ReportLabelCount[] }
  >(ENDPOINTS.admissionDean.reports.byStatus, { params: buildParams(range) });
  return extractArray(response.data);
}

export async function getDeanReportByFaculty(
  range?: ReportDateRange
): Promise<ReportLabelCount[]> {
  const response = await apiClient.get<
    ReportLabelCount[] | { data: ReportLabelCount[] }
  >(ENDPOINTS.admissionDean.reports.byFaculty, { params: buildParams(range) });
  return extractArray(response.data);
}

export async function getDeanReportByProgram(
  range?: ReportDateRange
): Promise<ReportLabelCount[]> {
  const response = await apiClient.get<
    ReportLabelCount[] | { data: ReportLabelCount[] }
  >(ENDPOINTS.admissionDean.reports.byProgram, { params: buildParams(range) });
  return extractArray(response.data);
}

export async function getDeanReportTimeInStatus(
  range?: ReportDateRange
): Promise<ReportTimeInStatus[]> {
  const response = await apiClient.get<
    ReportTimeInStatus[] | { data: ReportTimeInStatus[] }
  >(ENDPOINTS.admissionDean.reports.timeInStatus, { params: buildParams(range) });
  return extractArray(response.data);
}

export async function getDeanReportUploadVolume(
  range?: ReportDateRange
): Promise<ReportDateCount[]> {
  const response = await apiClient.get<
    ReportDateCount[] | { data: ReportDateCount[] }
  >(ENDPOINTS.admissionDean.reports.uploadVolume, { params: buildParams(range) });
  return extractArray(response.data);
}

export function getDeanReportAcceptanceRate(range?: ReportDateRange) {
  return getAcceptanceRateReport("admissionDean", range);
}

/** Aggregated student registration figures over all time; days and hours are in Asia/Gaza. */
export type DeanRegistrationReport = {
  funnel: {
    students_registered: number;
    students_verified: number;
    students_with_application: number;
    students_submitted: number;
    students_accepted: number;
  };
  registrations_by_day: { date: string; count: number }[];
  verification_methods: { method: string; count: number }[];
  /** Weekday 0 is Sunday. Hours without submissions are not listed. */
  submissions_by_weekday_hour: { weekday: number; hour: number; count: number }[];
  time_to_first_submission: { bucket: string; count: number }[];
  idle_drafts_over_7_days: number;
};

export async function getDeanRegistrationReport(): Promise<DeanRegistrationReport> {
  const response = await apiClient.get<DeanRegistrationReport>(ENDPOINTS.admissionDean.reports.registration);
  return extractResource<DeanRegistrationReport>(response.data);
}
