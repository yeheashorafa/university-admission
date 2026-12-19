import type { ApplicationDocument } from "../types/application-form.types";
import { isPhotoDocumentType } from "./wizard-hydration";

/** Name of the secondary school certificate document type (the backend's `high_school_certificate`). */
export const SECONDARY_CERTIFICATE_TYPE_NAME = "high_school_certificate";

type RequirableType = { name: string; is_required?: boolean };
type TypedDocumentType = RequirableType & { id: string | number };

/** The two faces of the national ID card (the backend's constants of the same names). */
const NATIONAL_ID_TYPE_NAMES = ["national_id_front", "national_id_back"];

/** The backend's `passport` type: required from a student without a national ID. */
const PASSPORT_TYPE_NAME = "passport";

export type DocumentRules = {
  /** Decides the identity image: the ID card, or otherwise the passport. */
  hasNationalId: boolean;
  /** The secondary school data is not from an imported record: the certificate cannot be pledged. */
  certificateNeedsUpload: boolean;
};

/** The catalog without the identity document that does not apply to this student. */
export function documentTypesFor<T extends RequirableType>(types: ReadonlyArray<T>, hasNationalId: boolean): T[] {
  return types.filter((type) =>
    hasNationalId ? type.name !== PASSPORT_TYPE_NAME : !NATIONAL_ID_TYPE_NAMES.includes(type.name),
  );
}

/**
 * Required in the catalog, the secondary school certificate, or the identity image: the national ID
 * card of a student who has one, otherwise the passport (the same rule as the backend). Only a required document asks for an upload or a pledge.
 */
export function isRequiredDocument(type: RequirableType, hasNationalId: boolean): boolean {
  return (
    Boolean(type.is_required) ||
    type.name === SECONDARY_CERTIFICATE_TYPE_NAME ||
    (hasNationalId ? NATIONAL_ID_TYPE_NAMES.includes(type.name) : type.name === PASSPORT_TYPE_NAME)
  );
}

export function canPledgeDocument(type: RequirableType, rules: DocumentRules): boolean {
  return (
    isRequiredDocument(type, rules.hasNationalId) &&
    !(rules.certificateNeedsUpload && type.name === SECONDARY_CERTIFICATE_TYPE_NAME)
  );
}

/** The photo is uploaded on its own step; here it counts as an uploaded document. */
export function withPhotoUpload(
  documents: ApplicationDocument[],
  documentTypes: ReadonlyArray<TypedDocumentType>,
  photoUrl: string | null,
): ApplicationDocument[] {
  const photoType = documentTypes.find(isPhotoDocumentType);
  if (!photoType || !photoUrl) return documents;
  const id = String(photoType.id);
  const photo = documents.find((document) => String(document.documentTypeId) === id);
  const uploaded = { ...photo, documentTypeId: id, uploaded: true, pledge: false };
  return photo
    ? documents.map((document) => (document === photo ? uploaded : document))
    : [...documents, uploaded];
}

/** Required types with neither a file nor an accepted pledge. */
export function missingRequiredDocuments<T extends TypedDocumentType>(
  documentTypes: ReadonlyArray<T>,
  documents: ApplicationDocument[],
  rules: DocumentRules,
): T[] {
  return documentTypes.filter((type) => {
    if (!isRequiredDocument(type, rules.hasNationalId)) return false;
    const document = documents.find((candidate) => String(candidate.documentTypeId) === String(type.id));
    return !document?.uploaded && !(document?.pledge && canPledgeDocument(type, rules));
  });
}
