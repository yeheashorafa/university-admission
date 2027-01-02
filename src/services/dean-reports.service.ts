import { extractApiError } from "@/lib/api/api-error";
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
  /** Students with no application row at all (a draft counts as started). Absent from an older server. */
  students_without_application?: number;
  /** The funnel in order. The first step has no step before it, so its rate and denominator are null. */
  funnel_steps?: DeanFunnelStep[];
};

/**
 * A percentage with the counts it was made from. The rate is null when the denominator is 0, so "no data" is never
 * shown as 0%.
 */
export type DeanRate = { rate: number | null; numerator: number; denominator: number };

export type DeanFunnelStep = {
  step: keyof DeanRegistrationReport["funnel"];
  count: number;
  rate: number | null;
  numerator: number;
  denominator: number | null;
};

/** Counts that follow the backend's definitions: drafts are not applications, in progress is not accepted. */
export type DeanApplicationFigures = {
  applications: number;
  accepted: number;
  in_progress: number;
  /** Accepted out of decided (accepted or rejected). The one to compare and rank by. */
  acceptance_rate: DeanRate;
  /**
   * Accepted out of all applications, in progress and cancelled included. Absent from a server deployed before the
   * two rates were split, whose acceptance_rate was this one.
   */
  progress_rate?: DeanRate;
  /** Acceptances cancelled after they were issued: the rate's numerator minus `accepted`. */
  cancelled_acceptances?: number;
};

export type DeanFacultySummary = DeanApplicationFigures & {
  faculty_id: number;
  label: string | null;
  label_ar: string | null;
  is_active: boolean;
  /** The program with the most applications; null when no program of the faculty has one. */
  top_program?: { program_id: number; label: string | null; label_ar: string | null; applications: number } | null;
  /** In progress with no real status change for more than `threshold_days`. Absent from an older server. */
  stalled?: number;
};

export type DeanFacultyProgram = DeanApplicationFigures & {
  program_id: number;
  label: string | null;
  label_ar: string | null;
  is_active: boolean;
  /** Null when the program has no applications. */
  dominant_status: string | null;
  dominant_status_count: number;
};

export type DeanFacultyReport = {
  faculty: { faculty_id: number; label: string | null; label_ar: string | null; is_active: boolean };
  totals: DeanApplicationFigures;
  programs: DeanFacultyProgram[];
};

export type DeanResponsible = "employee" | "department_head" | "student";

export type DeanStalledReport = {
  threshold_days: number;
  stalled_total: number;
  open_total: number;
  unknown_since: number;
  by_responsible: Record<DeanResponsible, number>;
  by_status: { status: string; responsible: DeanResponsible; open: number; stalled: number; unknown_since: number }[];
  reviewer_workload: { user_id: number; name: string; role: string; open_applications: number }[];
};

export type DeanGenderGroup = { applications: number; accepted: number; acceptance_rate: DeanRate };

export type DeanGenderGroups = Record<"male" | "female" | "unknown" | "all", DeanGenderGroup>;

/** Applicants and acceptance by the gender on the secondary school record (api.md 3.6.17). */
export type DeanGenderReport = {
  source: string;
  /** Distinct students with at least one application, each counted once. */
  applicants: { male: number; female: number; unknown: number; total: number };
  university: DeanGenderGroups;
  faculty: ({ faculty_id: number; label: string | null; label_ar: string | null } & DeanGenderGroups) | null;
};

export async function getDeanRegistrationReport(): Promise<DeanRegistrationReport> {
  const response = await apiClient.get<DeanRegistrationReport>(ENDPOINTS.admissionDean.reports.registration);
  return extractResource<DeanRegistrationReport>(response.data);
}

/** Every faculty, a faculty without applications included with zeros. */
export async function getDeanFacultiesReport(): Promise<DeanFacultySummary[]> {
  const response = await apiClient.get<DeanFacultySummary[] | { data: DeanFacultySummary[] }>(
    ENDPOINTS.admissionDean.reports.faculties,
  );
  return extractArray(response.data);
}

export async function getDeanFacultyReport(facultyId: string | number): Promise<DeanFacultyReport> {
  const response = await apiClient.get<DeanFacultyReport>(ENDPOINTS.admissionDean.reports.faculty(facultyId));
  return extractResource<DeanFacultyReport>(response.data);
}

export async function getDeanStalledReport(): Promise<DeanStalledReport> {
  const response = await apiClient.get<DeanStalledReport>(ENDPOINTS.admissionDean.reports.stalled);
  return extractResource<DeanStalledReport>(response.data);
}

/** The gender report, or null from an older server that does not have it (404), so its card is hidden. */
export async function getDeanGenderReport(): Promise<DeanGenderReport | null> {
  try {
    const response = await apiClient.get<DeanGenderReport>(ENDPOINTS.admissionDean.reports.gender);
    return extractResource<DeanGenderReport>(response.data);
  } catch (error) {
    if (extractApiError(error).status === 404) return null;
    throw error;
  }
}
