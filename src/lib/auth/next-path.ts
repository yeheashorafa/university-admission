import { routes, withLocale } from "@/constants/routes";

/** Stands in for the real origin: only whether the address stays on it matters. */
const ORIGIN = "http://app.invalid";

/** The path to open after signing in, or null when it is empty, outside the application or the login page itself. */
export function safeNextPath(next: string | null | undefined): string | null {
  // A browser reads "//host" and "/\host" as another site.
  if (!next?.startsWith("/") || next.includes("\\")) return null;

  let url: URL;
  try {
    url = new URL(next, ORIGIN);
  } catch {
    return null;
  }

  // Checked again after parsing: "/.//host" becomes "//host".
  if (url.origin !== ORIGIN || url.pathname.startsWith("//")) return null;
  if (url.pathname.replace(/^\/(ar|en)(?=\/)/, "") === routes.login) return null;

  return url.pathname + url.search + url.hash;
}

/** The login page, carrying the page to return to. */
export function loginPathFor(locale: string, currentPath: string): string {
  const login = withLocale(locale, routes.login);
  const next = safeNextPath(currentPath);

  return next ? `${login}?next=${encodeURIComponent(next)}` : login;
}
