/**
 * Limits for personal data typed into forms. The age limits mirror config/personal_data.php
 * on the backend (the backend is the one that enforces them). A national ID is exactly
 * 9 digits on both sides.
 */
export const MIN_AGE_YEARS = 18;
export const MAX_AGE_YEARS = 60;
export const NATIONAL_ID_LENGTH = 9;

export function isValidNationalId(value: string): boolean {
  return new RegExp(`^\\d{${NATIONAL_ID_LENGTH}}$`).test(value.trim());
}

/** A person's name: letters (with their vowel marks) and spaces, no digits or symbols. */
export function isValidPersonName(value: string): boolean {
  return /^(?=.*\p{L})[\p{L}\p{M} ]+$/u.test(value.trim().replace(/\s+/g, " "));
}

export type BirthDateProblem = "invalid" | "tooYoung" | "tooOld";

/** Why a YYYY-MM-DD date of birth is not acceptable on `today`, or null when it is. */
export function birthDateProblem(value: string, today: Date = new Date()): BirthDateProblem | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return "invalid";

  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const born = new Date(Date.UTC(year, month - 1, day));
  if (born.getUTCFullYear() !== year || born.getUTCMonth() !== month - 1 || born.getUTCDate() !== day) {
    return "invalid";
  }

  // Compare calendar dates, so the age is exact on the birthday.
  const edge = (years: number) =>
    Date.UTC(today.getFullYear() - years, today.getMonth(), today.getDate());
  if (born.getTime() > edge(MIN_AGE_YEARS)) return "tooYoung";
  // The maximum is inclusive: someone aged 60 is accepted until the 61st birthday.
  if (born.getTime() <= edge(MAX_AGE_YEARS + 1)) return "tooOld";
  return null;
}
