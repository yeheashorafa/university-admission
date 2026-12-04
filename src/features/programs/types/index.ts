import type {
  PublicFaculty,
  PublicProgram,
} from "@/services/public-catalog.service";

export type FacultyId =
  | "informationTechnology"
  | "engineering"
  | "medicine"
  | "healthSciences"
  | "science"
  | "education"
  | "shariaLaw"
  | "business";

export type FacultyViewModel = {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
};

export type ProgramViewModel = {
  id: string;
  name: string;
  description: string;
  minimumAverage: number;
  branches: string[];
  isActive: boolean;
  degree?: string;
  durationYears?: number;
  facultyName?: string;
};

function localizedText(
  locale: string,
  arabic: unknown,
  english: unknown
): string {
  const value = locale === "ar" ? arabic : english;
  return typeof value === "string" ? value.trim() : "";
}

function toMinimumAverage(program: PublicProgram): number {
  const raw = Number(program.minimum_average ?? program.minGPA ?? program.minimumAverage);
  return Number.isFinite(raw) && raw > 0 ? raw : 0;
}

export function mapFacultyToViewModel(
  faculty: PublicFaculty,
  locale: string
): FacultyViewModel {
  return {
    id: String(faculty.id),
    name: localizedText(locale, faculty.name_ar, faculty.name_en),
    description: localizedText(locale, faculty.description_ar, faculty.description_en),
    isActive: faculty.is_active ?? true,
  };
}

export function mapProgramToViewModel(
  program: PublicProgram,
  locale: string
): ProgramViewModel {
  const rawBranches = program.branches as unknown;
  let branchesList: unknown[] = [];

  if (Array.isArray(rawBranches)) {
    branchesList = rawBranches;
  } else if (typeof rawBranches === "string" && rawBranches.trim()) {
    try {
      const parsed = JSON.parse(rawBranches);
      branchesList = Array.isArray(parsed)
        ? parsed
        : rawBranches.split(",").map((s: string) => s.trim());
    } catch {
      branchesList = rawBranches.split(",").map((s: string) => s.trim());
    }
  }

  const mappedBranches = branchesList
    .map((item) => {
      if (typeof item === "object" && item !== null) {
        const branch = item as { name_ar?: string; name_en?: string };
        return localizedText(locale, branch.name_ar, branch.name_en);
      }
      return typeof item === "string" ? item.trim() : "";
    })
    .filter(Boolean);

  const facultyObj = program.faculty as PublicFaculty | undefined;
  const facultyName = facultyObj
    ? localizedText(locale, facultyObj.name_ar, facultyObj.name_en)
    : undefined;

  return {
    id: String(program.id),
    name: localizedText(locale, program.name_ar, program.name_en),
    description: localizedText(locale, program.description_ar, program.description_en),
    minimumAverage: toMinimumAverage(program),
    branches: mappedBranches,
    isActive: program.is_active ?? true,
    degree: program.degree ? String(program.degree) : undefined,
    durationYears:
      typeof (program.duration_years ?? program.durationYears) === "number"
        ? Number(program.duration_years ?? program.durationYears)
        : undefined,
    facultyName,
  };
}
