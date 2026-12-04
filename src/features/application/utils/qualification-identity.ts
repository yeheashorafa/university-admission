import {
  DEFAULT_QUALIFICATION_DATA,
} from "../constants/qualification.constants";
import type { QualificationData } from "../types/application-form.types";

export function applyVerificationMethod(
  data: QualificationData,
  method: QualificationData["verification_method"]
): QualificationData {
  return {
    ...data,
    verification_method: method,
  };
}

export function resetQualificationData(
  current: QualificationData
): QualificationData {
  return {
    ...DEFAULT_QUALIFICATION_DATA,
    national_id: current.isNationalIdReadOnly ? current.national_id || "" : "",
    isNationalIdReadOnly: Boolean(current.isNationalIdReadOnly),
  };
}
