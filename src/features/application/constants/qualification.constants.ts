export const DEFAULT_QUALIFICATION_DATA = {
  qualification_year: "",
  verification_method: "seat_number" as const,
  seat_number: "",
  national_id: "",
  result_check_method: "percentage" as const,
  tawjihi_percentage: undefined as number | undefined,
  tawjihi_total_score: undefined as number | undefined,
  isQualificationVerified: false,
  verificationSource: "pending_backend_api" as const,
  lockedQualificationFields: false,
};
