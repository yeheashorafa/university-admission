import {
  citiesByGovernorate,
  getOptionName,
  governorates,
  neighborhoodsByCity,
  type OptionItem,
} from "../data/palestine-addresses.data";

/** Translator for the "application" namespace (next-intl `useTranslations("application")`). */
export type ApplicationTranslator = (key: string) => string;

/** Backend enum value -> key under `application.*` in ar.json / en.json. */
export const ENUM_LABEL_KEYS = {
  birthPlace: {
    inside_palestine: "steps.basicData.insidePalestine",
    outside_palestine: "steps.basicData.outsidePalestine",
  },
  country: {
    Palestine: "steps.basicData.countries.palestine",
    Egypt: "steps.basicData.countries.egypt",
    Jordan: "steps.basicData.countries.jordan",
    "Saudi Arabia": "steps.basicData.countries.saudiArabia",
    UAE: "steps.basicData.countries.uae",
    Other: "steps.basicData.countries.other",
  },
  relationship: {
    father: "steps.guardianData.relationships.father",
    mother: "steps.guardianData.relationships.mother",
    brother: "steps.guardianData.relationships.brother",
    sister: "steps.guardianData.relationships.sister",
    paternal_uncle: "steps.guardianData.relationships.paternalUncle",
    maternal_uncle: "steps.guardianData.relationships.maternalUncle",
    grandfather: "steps.guardianData.relationships.grandfather",
    other: "steps.guardianData.relationships.other",
  },
  profession: {
    government_employee: "steps.guardianData.professions.governmentEmployee",
    unrwa_employee: "steps.guardianData.professions.unrwaEmployee",
    private_sector: "steps.guardianData.professions.privateSector",
    merchant: "steps.guardianData.professions.merchant",
    craftsman: "steps.guardianData.professions.craftsman",
    teacher: "steps.guardianData.professions.teacher",
    military: "steps.guardianData.professions.military",
    unemployed: "steps.guardianData.professions.unemployed",
    retired: "steps.guardianData.professions.retired",
    other: "steps.guardianData.professions.other",
  },
  workplace: {
    ministry_of_health: "steps.guardianData.workplaces.health",
    ministry_of_education: "steps.guardianData.workplaces.education",
    ministry_of_interior: "steps.guardianData.workplaces.interior",
    ministry_of_finance: "steps.guardianData.workplaces.finance",
    ministry_of_social_affairs: "steps.guardianData.workplaces.socialAffairs",
    ministry_of_awqaf: "steps.guardianData.workplaces.awqaf",
    ministry_of_justice: "steps.guardianData.workplaces.justice",
    ministry_of_public_works: "steps.guardianData.workplaces.publicWorks",
    ministry_of_agriculture: "steps.guardianData.workplaces.agriculture",
    ministry_of_transportation: "steps.guardianData.workplaces.transportation",
    unrwa: "steps.guardianData.workplaces.unrwa",
    private_sector: "steps.guardianData.workplaces.privateSector",
    ngo: "steps.guardianData.workplaces.ngo",
    self_employed: "steps.guardianData.workplaces.selfEmployed",
    other: "steps.guardianData.workplaces.other",
  },
  branch: {
    scientific: "steps.tawjihiData.branches.scientific",
    literary: "steps.tawjihiData.branches.literary",
    industrial: "steps.tawjihiData.branches.industrial",
    commercial: "steps.tawjihiData.branches.commercial",
    sharia: "steps.tawjihiData.branches.sharia",
  },
} as const;

export type EnumLabelGroup = keyof typeof ENUM_LABEL_KEYS;

/** "ministry_of_finance" -> "ministry of finance": the last resort, never a raw id. */
function humanize(value: string): string {
  return value.replace(/[_-]+/g, " ").trim();
}

/**
 * The translated label of a backend enum value. A value this app does not know is
 * shown as readable text instead of a raw identifier; an empty value is "-".
 */
export function enumLabel(
  t: ApplicationTranslator,
  group: EnumLabelGroup,
  value: string | null | undefined,
): string {
  const trimmed = value?.trim();
  if (!trimmed) return "-";
  const keys = ENUM_LABEL_KEYS[group] as Record<string, string>;
  const key = keys[trimmed];
  return key ? t(key) : humanize(trimmed);
}

function findOption(options: OptionItem[] | undefined, value: string): OptionItem | undefined {
  const lower = value.toLowerCase();
  return options?.find(
    (option) =>
      option.id === value || option.nameAr === value || option.nameEn.toLowerCase() === lower,
  );
}

export type AddressNames = { governorate: string; city: string; neighborhood: string };

/**
 * Readable governorate, city and neighborhood names. The wizard stores ids
 * ("khan_younis", "khan_younis_city", "katiba"); a free-text value the student
 * typed is returned as written.
 */
export function resolveAddressNames(
  address: { governorate?: string | null; city?: string | null; neighborhood?: string | null },
  locale: string,
): AddressNames {
  const governorateValue = address.governorate?.trim() ?? "";
  const governorate = governorateValue ? findOption(governorates, governorateValue) : undefined;
  const cityValue = address.city?.trim() ?? "";
  const cityPool = governorate
    ? citiesByGovernorate[governorate.id]
    : Object.values(citiesByGovernorate).flat();
  const city = cityValue ? findOption(cityPool, cityValue) : undefined;
  const neighborhoodValue = address.neighborhood?.trim() ?? "";
  const neighborhoodPool = city
    ? neighborhoodsByCity[city.id]
    : Object.values(neighborhoodsByCity).flat();
  const neighborhood = neighborhoodValue ? findOption(neighborhoodPool, neighborhoodValue) : undefined;

  const name = (option: OptionItem | undefined, raw: string) =>
    option ? getOptionName(option, locale) : raw ? humanize(raw) : "";
  return {
    governorate: name(governorate, governorateValue),
    city: name(city, cityValue),
    neighborhood: name(neighborhood, neighborhoodValue),
  };
}

/** Governorate / city / neighborhood / street as readable text parts. */
export function formatAddress(
  address: {
    governorate?: string | null;
    city?: string | null;
    neighborhood?: string | null;
    street?: string | null;
  },
  locale: string,
): string[] {
  const names = resolveAddressNames(address, locale);
  return [names.governorate, names.city, names.neighborhood, address.street?.trim() ?? ""].filter(
    (part) => part !== "",
  );
}

export type ReviewDocumentStatus = "uploaded" | "pledged" | "missing" | "notAttached";

export function documentStatus(
  doc: { uploaded: boolean; pledge: boolean } | undefined,
  required: boolean,
): ReviewDocumentStatus {
  if (doc?.uploaded) return "uploaded";
  if (!required) return "notAttached";
  return doc?.pledge ? "pledged" : "missing";
}

/**
 * The name of a document type in the UI language, from the catalog. Falls back to
 * the file name, then to a generic label; never to the numeric id.
 */
export function documentTypeLabel(
  documentTypeId: string | number,
  documentTypes: ReadonlyArray<{
    id: string | number;
    name: string;
    display_name_ar?: string | null;
    display_name_en?: string | null;
  }> | undefined,
  locale: string,
  fallback: string,
  fileName?: string,
): string {
  const type = documentTypes?.find((item) => String(item.id) === String(documentTypeId));
  if (type) {
    const localized = locale === "ar" ? type.display_name_ar : type.display_name_en;
    return localized || type.name || fileName || fallback;
  }
  return fileName || fallback;
}
