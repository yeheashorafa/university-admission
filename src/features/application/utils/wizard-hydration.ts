import type { StudentApplicationDetail } from "@/services/application.service";
import type { SecondarySchoolRecord } from "@/services/student-secondary-school-records.service";
import type { ApplicationWizardState, BasicPersonalData } from "../types/application-form.types";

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

/** The record holds the official date of birth: the form shows it and does not ask for it. */
export const recordHasBirthDate = (record?: SecondarySchoolRecord | null): boolean => Boolean(record?.date_of_birth);

/** The record holds the English name: the form shows it and does not ask for it. */
export const recordHasEnglishName = (record?: SecondarySchoolRecord | null): boolean => Boolean(record?.english_name?.first);

/**
 * The basic data with the record's official date of birth and English name put over
 * whatever else was entered or loaded. Returns the same object when nothing changes.
 */
export function basicDataFromRecord(
  basic: BasicPersonalData,
  record?: SecondarySchoolRecord | null,
): BasicPersonalData {
  if (!record) return basic;
  const next = { ...basic };

  if (recordHasBirthDate(record)) next.birthDate = String(record.date_of_birth);

  if (recordHasEnglishName(record)) {
    const name = record.english_name;
    next.firstNameEn = name?.first ?? "";
    next.fatherNameEn = name?.father ?? "";
    next.grandfatherNameEn = name?.grandfather ?? "";
    next.lastNameEn = name?.family ?? "";
  }

  const unchanged = (Object.keys(next) as (keyof BasicPersonalData)[]).every((key) => next[key] === basic[key]);
  return unchanged ? basic : next;
}

/**
 * Fills the wizard from what the backend already holds (application, secondary
 * school record and its preferences). The record's values are official and always
 * win; the saved preferences only fill an empty selection.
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

    // The imported record is the official source: its year, seat number and average
    // replace anything already in the wizard, so a different value is never kept.
    const hasAverage = average !== undefined && !Number.isNaN(average);

    next = {
      ...next,
      basicData: basicDataFromRecord(next.basicData, record),
      qualificationData: {
        ...q,
        qualification_year: year || q.qualification_year,
        seat_number: schoolId || q.seat_number,
        tawjihi_percentage: hasAverage ? average : q.tawjihi_percentage,
      },
      tawjihi: {
        ...tj,
        studyYear: year || tj.studyYear,
        seatNumber: schoolId || tj.seatNumber,
        percentage: hasAverage ? String(average) : tj.percentage,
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

export function isPhotoDocumentType(type: { name: string }): boolean {
  const name = type.name.toLowerCase();
  return ["photo", "personal", "صورة", "شخصية"].some((word) => name.includes(word));
}

// A rejected file has to be uploaded again, the same rule as the backend checklist.
const usableDocuments = (application?: StudentApplicationDetail | null) =>
  (application?.documents ?? []).filter((document) => document.status !== "rejected");

/**
 * Marks the documents already attached to the application as uploaded, and the
 * saved pledges as pledged. A type the student has touched in this session is left
 * as it is. No uploadedDocumentId is set: these are attached already, and attaching
 * them again on submit could put an older file back over one uploaded since.
 */
export function hydrateUploadedDocuments(
  state: ApplicationWizardState,
  application?: StudentApplicationDetail | null,
): ApplicationWizardState {
  const current = state.documents.documents;
  const known = new Set(current.map((document) => String(document.documentTypeId)));
  const restored = usableDocuments(application).map((document) => ({
    documentTypeId: String(document.documentTypeId),
    uploaded: true,
    pledge: false,
  }));
  const uploaded = new Set(restored.map((document) => document.documentTypeId));
  const pledged = (application?.documentPledges ?? [])
    .filter((typeId) => !uploaded.has(String(typeId)))
    .map((typeId) => ({ documentTypeId: String(typeId), uploaded: false, pledge: true }));
  const added = [...restored, ...pledged].filter((document) => !known.has(document.documentTypeId));
  if (added.length === 0) return state;
  return { ...state, documents: { documents: [...current, ...added] } };
}

/** The id of the attached personal photo, whose link is needed for the preview. */
export function findPhotoDocumentId(
  application: StudentApplicationDetail | null | undefined,
  documentTypes: ReadonlyArray<{ id: string | number; name: string }> | undefined,
): string | number | null {
  const photoType = documentTypes?.find(isPhotoDocumentType);
  if (!photoType) return null;
  const photo = usableDocuments(application).find(
    (document) => String(document.documentTypeId) === String(photoType.id),
  );
  return photo?.id ?? null;
}
