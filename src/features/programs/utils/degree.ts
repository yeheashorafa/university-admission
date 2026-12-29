export type DegreeTranslationKey = "degrees.bachelor" | "degrees.master" | "degrees.doctorate" | "degrees.diploma";

export function getDegreeTranslationKey(
  degree: string | null | undefined
): DegreeTranslationKey | null {
  const normalized = String(degree ?? "").trim().toLowerCase();
  if (!normalized) return null;

  if (normalized.includes("bachelor") || normalized.includes("بكالوريوس")) {
    return "degrees.bachelor";
  }
  // The server labels the degree in Arabic; the key lets the page show it in its own language.
  if (normalized.includes("master") || normalized.includes("ماجستير")) {
    return "degrees.master";
  }
  if (normalized.includes("doctor") || normalized.includes("دكتوراه")) {
    return "degrees.doctorate";
  }
  if (normalized.includes("diploma") || normalized.includes("دبلوم")) {
    return "degrees.diploma";
  }

  return null;
}
