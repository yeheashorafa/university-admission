import type { StudentApplicationDetail } from "@/services/application.service";
import type { SecondarySchoolRecord } from "@/services/student-secondary-school-records.service";
import type { ApplicationWizardState } from "../types/application-form.types";

export type WizardHydrationSource = {
  /** The student's imported secondary school (Tawjihi) record. */
  record?: SecondarySchoolRecord | null;
  /** The saved application (draft) opened with ?id=. */
  application?: StudentApplicationDetail | null;
};

export type HydratedWizard = {
  state: ApplicationWizardState;
  /** Program names of the saved preferences, keyed by program id. */
  preferenceNames: Record<string, string>;
};

/**
 * Fills the wizard from what the backend already holds (application, secondary
 * school record and its preferences). Only empty fields are filled, so anything
 * the student has typed since the page loaded is kept.
 */
export function hydrateWizardState(
  state: ApplicationWizardState,
  source: WizardHydrationSource,
): HydratedWizard {
  const { record, application } = source;
  let next = state;
  const preferenceNames: Record<string, string> = {};

  if (record) {
    const year = record.graduation_year != null ? String(record.graduation_year) : "";
    const average = record.average != null ? Number(record.average) : undefined;
    const schoolId = record.student_school_id ?? "";
    const q = next.qualificationData;
    const tj = next.tawjihi;

    next = {
      ...next,
      qualificationData: {
        ...q,
        qualification_year: q.qualification_year || year,
        seat_number: q.seat_number || schoolId,
        tawjihi_percentage:
          q.tawjihi_percentage === undefined && average !== undefined && !Number.isNaN(average)
            ? average
            : q.tawjihi_percentage,
      },
      tawjihi: {
        ...tj,
        studyYear: tj.studyYear || year,
        seatNumber: tj.seatNumber || schoolId,
        percentage:
          tj.percentage || (average !== undefined && !Number.isNaN(average) ? String(average) : ""),
      },
    };
  }

  if (application?.preferences?.length) {
    const ordered = [...application.preferences].sort((a, b) => a.order - b.order);
    for (const preference of ordered) {
      if (preference.programName) {
        preferenceNames[String(preference.programId)] = preference.programName;
      }
    }
    if (next.preferences.preferences.length === 0) {
      next = {
        ...next,
        preferences: { preferences: ordered.map((preference) => preference.programId) },
      };
    }
  }

  return { state: next, preferenceNames };
}
