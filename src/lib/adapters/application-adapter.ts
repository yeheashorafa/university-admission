import type { BackendApplicationStatus } from "./status-adapter";
import { normalizeStatus } from "./status-adapter";

export type BackendApplicationRaw = {
  id: string | number;
  application_number?: string;
  applicationNo?: string;
  application_no?: string;
  code?: string;
  number?: string;
  status?: string;
  admission_cycle_id?: string | number;
  admissionCycleId?: string | number;
  application_type_id?: string | number;
  applicationTypeId?: string | number;
  program_id?: string | number;
  programId?: string | number;
  /** Secondary school average, sent when the endpoint loaded the student's record. */
  average?: number | string | null;
  faculty_name_ar?: string | null;
  faculty_name_en?: string | null;
  submitted_at?: string;
  submittedAt?: string;
  created_at?: string;
  createdAt?: string;
  decision_reason?: string;
  rejectionReason?: string;
  student_notes?: string;
  notes?: string;
  university_number?: string;
  universityNumber?: string;
  assigned_reviewer_id?: string | number;
  assignedReviewerId?: string | number;
  assigned_reviewer?: {
    id?: string | number;
    name?: string;
    email?: string;
  };
  applicant?: {
    id?: string | number;
    name?: string;
    first_name_ar?: string;
    father_name_ar?: string;
    family_name_ar?: string;
    national_id?: string;
    email?: string;
    phone?: string;
  };
  student?: {
    id?: string | number;
    name?: string;
    first_name_ar?: string;
    father_name_ar?: string;
    family_name_ar?: string;
    national_id?: string;
    email?: string;
    phone?: string;
  };
  user?: {
    id?: string | number;
    name?: string;
    national_id?: string;
    email?: string;
    phone?: string;
  };
  program?: {
    id?: string | number;
    name_ar?: string;
    name_en?: string;
    name?: string;
    faculty?: { name_ar?: string; name_en?: string; name?: string };
  };
  selected_program?: {
    id?: string | number;
    name_ar?: string;
    name_en?: string;
    name?: string;
    faculty?: { name_ar?: string; name_en?: string; name?: string };
  };
  selectedProgram?: {
    faculty?: { name_ar?: string; name_en?: string; name?: string };
    id?: string | number;
    name_ar?: string;
    name_en?: string;
    name?: string;
  };
  admission_cycle?: {
    id?: string | number;
    name?: string;
  };
  uploaded_documents?: Array<{
    id: string | number;
    document_type_id: string | number;
    status?: string;
  }>;
  document_pledges?: Array<string | number>;
  /** Only the detail response sends it. `changed_by` is a user id and is deliberately not read. */
  status_history?: Array<{
    new_status: string;
    reason?: string | null;
    created_at?: string | null;
  }>;
  preferences?: Array<{
    id?: string | number;
    program_id?: string | number;
    programId?: string | number;
    order?: number;
    program?: {
      name_ar?: string;
      name_en?: string;
      name?: string;
    };
  }>;
};

export type StudentStatusEvent = {
  status: BackendApplicationStatus;
  /** Submitting is the only step a student takes; every other change is the university's. */
  actor: "student" | "university";
  reason?: string;
  createdAt?: string;
};

/** The backend stores the AI score as the reason of an automatic forward. That is for staff only. */
const STAFF_ONLY_REASON = /^ai_/;

export type StudentApplicationDetail = {
  id: string | number;
  applicationNo: string;
  status: BackendApplicationStatus;
  admissionCycleId?: string | number;
  applicationTypeId?: string | number;
  programId?: string | number;
  programName?: string;
  programNameAr?: string;
  programNameEn?: string;
  facultyName?: string;
  facultyNameAr?: string;
  facultyNameEn?: string;
  /** Secondary school average; undefined when the response has none. */
  average?: number;
  submittedAt?: string;
  createdAt?: string;
  rejectionReason?: string;
  studentNotes?: string;
  universityNumber?: string;
  applicantName?: string;
  applicantNationalId?: string;
  applicantEmail?: string;
  applicantPhone?: string;
  assignedReviewerId?: string | number;
  assignedReviewer?: {
    id: string | number;
    name: string;
    email?: string;
  };
  selectedPrograms?: (string | number)[];
  academicInfo?: {
    branch?: string;
    average?: number;
    graduationYear?: string;
    school?: string;
  };
  personalInfo?: {
    firstName?: string;
    fatherName?: string;
    familyName?: string;
    nationalId?: string;
    birthDate?: string;
    gender?: string;
    nationality?: string;
  };
  preferences?: Array<{
    programId: string | number;
    programName?: string;
    order: number;
  }>;
  /** Documents attached to the application; only the detail response sends them. */
  /** Ids of the document types the student undertook to upload later. */
  documentPledges?: string[];
  statusHistory?: StudentStatusEvent[];
  documents?: Array<{
    id: string | number;
    documentTypeId: string | number;
    status?: string;
  }>;
};

/** The program name in the page language; `arabicOnly` when an English page has only the Arabic one. */
export function localizedProgramName(
  app: { programName?: string; programNameAr?: string; programNameEn?: string },
  locale: string,
): { name: string | undefined; arabicOnly: boolean } {
  if (locale === "ar") return { name: app.programNameAr || app.programName, arabicOnly: false };
  if (app.programNameEn) return { name: app.programNameEn, arabicOnly: false };
  return { name: app.programNameAr || app.programName, arabicOnly: Boolean(app.programNameAr) };
}

/** The faculty name in the page language; the other language only when this one is missing. */
export function localizedFacultyName(
  app: { facultyName?: string; facultyNameAr?: string; facultyNameEn?: string },
  locale: string,
): string | undefined {
  const [first, second] = locale === "ar" ? [app.facultyNameAr, app.facultyNameEn] : [app.facultyNameEn, app.facultyNameAr];
  return first || second || app.facultyName;
}

export function adaptBackendApplication(
  raw: BackendApplicationRaw,
  locale: string = "ar"
): StudentApplicationDetail {
  const status = normalizeStatus(raw.status);

  const prog = raw.program || raw.selected_program || raw.selectedProgram;

  const programName = prog
    ? locale === "ar"
      ? prog.name_ar || prog.name_en || prog.name || ""
      : prog.name_en || prog.name_ar || prog.name || ""
    : undefined;

  const faculty = prog?.faculty;
  const facultyName = faculty
    ? locale === "ar"
      ? faculty.name_ar || faculty.name_en || faculty.name
      : faculty.name_en || faculty.name_ar || faculty.name
    : undefined;

  const facultyNameAr = raw.faculty_name_ar ?? faculty?.name_ar;
  const facultyNameEn = raw.faculty_name_en ?? faculty?.name_en;
  const parsedAverage = raw.average === null || raw.average === undefined || raw.average === "" ? NaN : Number(raw.average);
  const average = Number.isFinite(parsedAverage) ? parsedAverage : undefined;

  const preferencesMapped = (raw.preferences || []).map((pref, idx) => ({
    programId: pref.program_id ?? pref.programId ?? pref.id ?? "",
    programName: pref.program
      ? locale === "ar"
        ? pref.program.name_ar || pref.program.name_en || pref.program.name
        : pref.program.name_en || pref.program.name_ar || pref.program.name
      : undefined,
    order: pref.order ?? idx + 1,
  }));

  const applicant = raw.applicant || raw.student || raw.user;

  const applicantName = applicant
    ? applicant.name ||
      [
        (applicant as { first_name_ar?: string }).first_name_ar,
        (applicant as { father_name_ar?: string }).father_name_ar,
        (applicant as { family_name_ar?: string }).family_name_ar,
      ]
        .filter(Boolean)
        .join(" ")
    : undefined;

  const appNo =
    raw.application_number ||
    raw.applicationNo ||
    raw.application_no ||
    raw.code ||
    raw.number ||
    String(raw.id);

  return {
    id: raw.id,
    applicationNo: appNo,
    status,
    admissionCycleId: raw.admission_cycle_id ?? raw.admissionCycleId,
    applicationTypeId: raw.application_type_id ?? raw.applicationTypeId,
    programId: raw.program_id ?? raw.programId ?? prog?.id,
    programName,
    programNameAr: prog?.name_ar || undefined,
    programNameEn: prog?.name_en || undefined,
    facultyName: facultyName ?? (locale === "ar" ? facultyNameAr || facultyNameEn : facultyNameEn || facultyNameAr),
    facultyNameAr: facultyNameAr || undefined,
    facultyNameEn: facultyNameEn || undefined,
    average,
    submittedAt: raw.submitted_at ?? raw.submittedAt,
    createdAt: raw.created_at ?? raw.createdAt,
    rejectionReason: raw.decision_reason ?? raw.rejectionReason,
    studentNotes: raw.student_notes ?? raw.notes,
    universityNumber: raw.university_number ?? raw.universityNumber,
    applicantName,
    applicantNationalId: applicant?.national_id,
    applicantEmail: applicant?.email,
    applicantPhone: applicant?.phone,
    assignedReviewerId: raw.assigned_reviewer_id ?? raw.assignedReviewerId ?? raw.assigned_reviewer?.id,
    assignedReviewer: raw.assigned_reviewer?.id
      ? {
          id: raw.assigned_reviewer.id,
          name: raw.assigned_reviewer.name || "",
          email: raw.assigned_reviewer.email,
        }
      : undefined,
    preferences: preferencesMapped,
    documentPledges: raw.document_pledges?.map(String),
    statusHistory: raw.status_history
      ?.map((entry): StudentStatusEvent => {
        const newStatus = normalizeStatus(entry.new_status);
        return {
          status: newStatus,
          actor: newStatus === "submitted" ? "student" : "university",
          reason: entry.reason && !STAFF_ONLY_REASON.test(entry.reason) ? entry.reason : undefined,
          createdAt: entry.created_at ?? undefined,
        };
      })
      // Oldest first; events of the same instant keep the order the backend sent.
      .sort((a, b) => Date.parse(a.createdAt ?? "") - Date.parse(b.createdAt ?? "") || 0),
    documents: raw.uploaded_documents?.map((document) => ({
      id: document.id,
      documentTypeId: document.document_type_id,
      status: document.status,
    })),
  };
}
