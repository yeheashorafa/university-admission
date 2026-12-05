export function isArabicLocale(locale: string) {
  return locale === "ar";
}

export function getNextLocale(locale: string) {
  return isArabicLocale(locale) ? "en" : "ar";
}

export function textDirection(locale: string) {
  return isArabicLocale(locale) ? "rtl" : "ltr";
}

export function offscreenSidebarClass(locale: string) {
  return isArabicLocale(locale) ? "translate-x-full" : "-translate-x-full";
}

export function stepProgressOffset(locale: string) {
  return isArabicLocale(locale)
    ? { right: "auto", left: undefined }
    : { right: undefined, left: "1rem" };
}

export function pickLocalized(
  locale: string,
  ar?: string | null,
  en?: string | null,
) {
  return isArabicLocale(locale) ? ar || en : en || ar;
}

export function localizedValue<T>(locale: string, ar: T, en: T) {
  return isArabicLocale(locale) ? ar : en;
}
