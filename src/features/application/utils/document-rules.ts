import type { ApplicationDocument } from "../types/application-form.types";
import { isPhotoDocumentType } from "./wizard-hydration";

/** Name of the secondary school certificate document type (the backend's `high_school_certificate`). */
export const SECONDARY_CERTIFICATE_TYPE_NAME = "high_school_certificate";

type RequirableType = { name: string; is_required?: boolean };
type TypedDocumentType = RequirableType & { id: string | number };

/**
 * Required in the catalog, or the certificate while the secondary school data is unconfirmed.
 * Only a required document asks for an upload or a pledge.
 */
export function isRequiredDocument(type: RequirableType, certificateMandatory: boolean): boolean {
  return Boolean(type.is_required) || (certificateMandatory && type.name === SECONDARY_CERTIFICATE_TYPE_NAME);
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

/** Required types with neither a file nor a pledge. */
export function missingRequiredDocuments<T extends TypedDocumentType>(
  documentTypes: ReadonlyArray<T>,
  documents: ApplicationDocument[],
  certificateMandatory: boolean,
): T[] {
  return documentTypes.filter((type) => {
    if (!isRequiredDocument(type, certificateMandatory)) return false;
    const document = documents.find((candidate) => String(candidate.documentTypeId) === String(type.id));
    return !document?.uploaded && !document?.pledge;
  });
}
