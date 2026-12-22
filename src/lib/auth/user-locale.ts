import type { AuthUser } from "@/services/auth.service";

/** The language to open after signing in: the one the user saved, else the one of the page they are on. */
export function localeAfterLogin(user: Pick<AuthUser, "locale">, pageLocale: string): "ar" | "en" {
  if (user.locale === "ar" || user.locale === "en") return user.locale;
  return pageLocale === "en" ? "en" : "ar";
}

/** The same path in another language; a path without a language prefix gets one. */
export function inLocale(path: string, locale: string): string {
  const rest = path.replace(/^\/(ar|en)(?=\/|\?|#|$)/, "");
  return `/${locale}${rest === "/" ? "" : rest}`;
}
