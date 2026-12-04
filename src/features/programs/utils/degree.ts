export type DegreeTranslationKey = "degrees.bachelor" | "degrees.diploma";

export function getDegreeTranslationKey(
  degree: string | null | undefined
): DegreeTranslationKey | null {
  const normalized = String(degree ?? "").trim().toLowerCase();
  if (!normalized) return null;

  if (normalized.includes("bachelor") || normalized.includes("بكالوريوس")) {
    return "degrees.bachelor";
  }
  if (normalized.includes("diploma") || normalized.includes("دبلوم")) {
    return "degrees.diploma";
  }

  return null;
}
