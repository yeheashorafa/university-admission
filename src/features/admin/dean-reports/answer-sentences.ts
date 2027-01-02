import type { DeanFacultySummary, DeanGenderReport, DeanRate, DeanRegistrationReport } from "@/services/dean-reports.service";

/** The count forms in `admin.deanReports.count`; each gives the noun its right plural in Arabic. */
export type CountKind = "students" | "applications" | "applicationsGen" | "days";

/**
 * A value in a sentence template:
 * - a number or a name, passed as is (a number is plural-selected and isolated by the template's `<n>` tag);
 * - a counted noun, rendered with `count.<kind>`;
 * - a decided sample, rendered with `figures.ofDecided`;
 * - a rate (0–100, or null), rendered as a percentage.
 */
export type SentenceValue =
  | number
  | string
  | { count: CountKind; value: number }
  | { sample: DeanRate }
  | { percent: number | null }
  | { part: SentencePart };

/** One sentence of an answer: a message key under `admin.deanReports` and the values its template takes. */
export type SentencePart = { key: string; values?: Record<string, SentenceValue> };

export const counted = (count: CountKind, value: number): SentenceValue => ({ count, value });

/* The overview (§2.1). */

export type OverviewFigures = { submitted: number; accepted: number; inProgress: number };

/** Submitted, accepted and in progress: the faculties' sums, on the definitions of api.md 3.6.12. */
export function overviewFigures(faculties: Pick<DeanFacultySummary, "applications" | "accepted" | "in_progress">[]): OverviewFigures {
  return faculties.reduce(
    (sum, row) => ({ submitted: sum.submitted + row.applications, accepted: sum.accepted + row.accepted, inProgress: sum.inProgress + row.in_progress }),
    { submitted: 0, accepted: 0, inProgress: 0 },
  );
}

export type OverviewAnswerInput = OverviewFigures & { registered: number; stalled: number; thresholdDays: number };

/** The overview's answer: who registered, what was submitted and accepted, then what is in progress and stalled. */
export function overviewAnswer(input: OverviewAnswerInput): SentencePart[] {
  const { registered, submitted, accepted, inProgress, stalled, thresholdDays } = input;
  const students = counted("students", registered);
  if (registered === 0) return [{ key: "answer.noStudents" }];
  if (submitted === 0) return [{ key: "overview.answer.noApplications", values: { students } }];

  const applications = counted("applications", submitted);
  const opening: SentencePart =
    accepted > 0
      ? { key: "overview.answer.openingAccepted", values: { students, applications, accepted } }
      : { key: "overview.answer.openingNoneAccepted", values: { students, applications } };
  const days = counted("days", thresholdDays);
  const progress: SentencePart =
    inProgress === 0
      ? { key: "overview.answer.inProgressNone" }
      : stalled > 0
        ? { key: "overview.answer.stalledSome", values: { stalled, inProgress: counted("applicationsGen", inProgress), days } }
        : { key: "overview.answer.stalledNone", values: { inProgress: counted("applications", inProgress), days } };
  return [opening, progress];
}

/** Students with no application at all; from an older server, those registered minus those with an application. */
export function notStartedCount(registration: Pick<DeanRegistrationReport, "funnel" | "students_without_application">): number {
  return registration.students_without_application ?? Math.max(0, registration.funnel.students_registered - registration.funnel.students_with_application);
}

/** Active faculties without applications, in the backend's order. */
export function emptyFaculties<T extends Pick<DeanFacultySummary, "applications" | "is_active">>(faculties: T[]): T[] {
  return faculties.filter((row) => row.is_active && row.applications === 0);
}

/** Each gender's share of the applicants, one decimal; null when there are none. */
export function genderShares(applicants: DeanGenderReport["applicants"]): Record<"male" | "female" | "unknown", number> | null {
  if (applicants.total === 0) return null;
  const share = (count: number) => Math.round((count / applicants.total) * 1000) / 10;
  return { male: share(applicants.male), female: share(applicants.female), unknown: share(applicants.unknown) };
}
