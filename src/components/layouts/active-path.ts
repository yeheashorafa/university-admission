import { routes } from "@/constants/routes";
import { userRoles } from "@/constants/roles";

/** Path without the locale prefix, e.g. "/ar/admin/users" -> "/admin/users". */
export function stripLocale(pathname: string | null | undefined): string {
  return (pathname ?? "").replace(/^\/(ar|en)(?=\/|$)/, "") || "/";
}

/**
 * Which sidebar item is highlighted. Derived from the URL, since the sidebar now
 * lives in the admin layout and no longer receives it from each page.
 */
export function getAdminActivePath(pathname: string | null | undefined, role?: string | null): string {
  const path = stripLocale(pathname);

  // Employees reach an application from the manual-review queue, not the full list.
  if (role === userRoles.admissionEmployee && path.startsWith(`${routes.adminApplications}/`)) {
    return routes.adminManualReview;
  }

  return path;
}

/** Which navbar item is highlighted for the student pages that share one layout. */
export function getStudentActivePath(pathname: string | null | undefined): string {
  const path = stripLocale(pathname);

  if (/^\/applications\/[^/]+\/status$/.test(path)) return routes.status;
  if (/^\/applications\/[^/]+\/social-research$/.test(path)) return routes.socialResearch;
  if (path.startsWith(`${routes.application}/`)) return routes.application;
  if (path === routes.status || path.startsWith(`${routes.status}/`)) return routes.status;
  if (path === routes.socialResearch || path.startsWith(`${routes.socialResearch}/`)) return routes.socialResearch;

  return path;
}
