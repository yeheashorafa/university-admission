import type { DeanFacultySummary, DeanGenderReport, DeanRate, DeanRegistrationReport } from "@/services/dean-reports.service";

/** The count forms in `admin.deanReports.count`; each gives the noun its right plural in Arabic. */
export type CountKind = "students" | "applications" | "applicationsGen" | "applicationsWithBa" | "days";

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

/* The faculties page (§2.2). */

export type FacultySortColumn = "name" | "applications" | "decided" | "accepted" | "rate" | "stalled";
export type FacultySort = { column: FacultySortColumn; direction: "asc" | "desc" };

/** The backend's order: most applications first. */
export const DEFAULT_FACULTY_SORT: FacultySort = { column: "applications", direction: "desc" };

/**
 * The faculties in the order asked for. A faculty with nothing decided has no rate: it is last in both directions.
 * Ties keep the backend's order (the sort is stable).
 */
export function sortFaculties<T extends DeanFacultySummary>(rows: T[], sort: FacultySort, nameOf: (row: T) => string, locale: string): T[] {
  const sign = sort.direction === "asc" ? 1 : -1;
  const value = (row: T): number | null => {
    switch (sort.column) {
      case "applications": return row.applications;
      case "decided": return row.acceptance_rate.denominator;
      case "accepted": return row.accepted;
      case "rate": return row.acceptance_rate.rate;
      case "stalled": return row.stalled ?? 0;
      default: return null;
    }
  };
  return [...rows].sort((a, b) => {
    if (sort.column === "name") return sign * nameOf(a).localeCompare(nameOf(b), locale);
    const [left, right] = [value(a), value(b)];
    if (left === null || right === null) return left === right ? 0 : left === null ? 1 : -1;
    return sign * (left - right);
  });
}

/** The university's acceptance rate: the faculties' decided and accepted decisions, added up. */
export function universityRate(faculties: Pick<DeanFacultySummary, "acceptance_rate">[]): DeanRate {
  const numerator = faculties.reduce((sum, row) => sum + row.acceptance_rate.numerator, 0);
  const denominator = faculties.reduce((sum, row) => sum + row.acceptance_rate.denominator, 0);
  return { numerator, denominator, rate: denominator === 0 ? null : Math.round((numerator / denominator) * 1000) / 10 };
}

/**
 * The faculties' answer: how far applications reached and where most went, then the university's rate (count first)
 * and how many faculties have stalled applications. Without `stalled` (an older server) the rate clause stands alone.
 */
export function facultiesAnswer<T extends DeanFacultySummary>(faculties: T[], thresholdDays: number, nameOf: (row: T) => string): SentencePart[] {
  const withApplications = faculties.filter((row) => row.applications > 0);
  if (withApplications.length === 0) return [{ key: "academics.answer.none" }];

  // The backend sends the busiest first; on a tie, the one it sends first.
  const busiest = withApplications.reduce((best, row) => (row.applications > best.applications ? row : best));
  // «ب» travels with the count: «بطلب واحد», «بطلبين», but «بـ14 طلباً» before a digit.
  const applications = counted("applicationsWithBa", busiest.applications);
  const first: SentencePart =
    withApplications.length === 1
      ? { key: "academics.answer.onlyOne", values: { name: nameOf(busiest), applications } }
      : { key: "academics.answer.spread", values: { withApplications: withApplications.length, facultiesCount: faculties.length, name: nameOf(busiest), applications } };

  const sample = universityRate(faculties);
  const rate: SentencePart =
    sample.denominator > 0
      ? { key: "academics.answer.rateSome", values: { sample: { sample }, rate: { percent: sample.rate } } }
      : { key: "academics.answer.rateNone" };
  // A server sends `stalled` on every row or on none.
  if (!faculties.some((row) => row.stalled !== undefined)) return [first, { key: "academics.answer.secondRateOnly", values: { rate: { part: rate } } }];

  const days = counted("days", thresholdDays);
  const stalledFaculties = faculties.filter((row) => (row.stalled ?? 0) > 0).length;
  const stalled: SentencePart =
    stalledFaculties > 0
      ? { key: "academics.answer.stalledSome", values: { faculties: stalledFaculties, days } }
      : { key: "academics.answer.stalledNone", values: { days } };
  return [first, { key: "academics.answer.second", values: { rate: { part: rate }, stalled: { part: stalled } } }];
}
