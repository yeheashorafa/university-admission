import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/**
 * Finds which message paths (`admin`, `admin.notifications`, ...) the code of each page area reads,
 * by following the imports of the area's files. Used to write src/i18n/message-scopes.ts and to check it.
 */
const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "src");
const LOCALE_DIR = path.join(SRC, "app", "[locale]");

export type AreaName = "root" | "admin" | "student" | "auth" | "landing" | "programs" | "faculties" | "application" | "unauthorized";

/** The files of each area: the route folder, plus (for the root) the providers it renders. */
export const AREA_ROOTS: Record<AreaName, string[]> = {
  root: [
    path.join(LOCALE_DIR, "layout.tsx"),
    path.join(LOCALE_DIR, "error.tsx"),
    path.join(LOCALE_DIR, "not-found.tsx"),
    path.join(LOCALE_DIR, "[...notFound]"),
    path.join(SRC, "components", "providers"),
  ],
  admin: [path.join(LOCALE_DIR, "admin")],
  student: [path.join(LOCALE_DIR, "(student)")],
  auth: [path.join(LOCALE_DIR, "(auth)")],
  landing: [path.join(LOCALE_DIR, "page.tsx")],
  programs: [path.join(LOCALE_DIR, "programs")],
  faculties: [path.join(LOCALE_DIR, "faculties")],
  application: [path.join(LOCALE_DIR, "application")],
  unauthorized: [path.join(LOCALE_DIR, "unauthorized")],
};

export function readMessages(locale: "ar" | "en"): Record<string, unknown> {
  return JSON.parse(readFileSync(path.join(SRC, "messages", `${locale}.json`), "utf8"));
}

function sourceFiles(entry: string): string[] {
  if (!existsSync(entry)) return [];
  if (statSync(entry).isFile()) return [entry];
  return readdirSync(entry, { withFileTypes: true }).flatMap((item) => {
    const full = path.join(entry, item.name);
    if (item.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(item.name) ? [full] : [];
  });
}

const IMPORT = /(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g;

function resolveImport(from: string, specifier: string): string | null {
  const base = specifier.startsWith("@/") ? path.join(SRC, specifier.slice(2)) : specifier.startsWith(".") ? path.resolve(path.dirname(from), specifier) : null;
  if (base === null) return null;
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

function closure(roots: string[]): string[] {
  const seen = new Set<string>();
  const stack = roots.flatMap(sourceFiles);
  while (stack.length > 0) {
    const file = stack.pop() as string;
    // The scope list itself names message paths; reading it back would make every area contain every other one.
    if (seen.has(file) || file.endsWith(path.join("i18n", "message-scopes.ts"))) continue;
    seen.add(file);
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(IMPORT)) {
      const target = resolveImport(file, match[1]);
      if (target !== null) stack.push(target);
    }
  }
  return [...seen];
}

/** The longest part of a dotted key that exists in the messages: `admin.states.x.y` -> `admin.states` when `x` is missing. */
function existingPrefix(messages: Record<string, unknown>, key: string): string | null {
  const parts = key.split(".").filter(Boolean);
  let node: unknown = messages;
  const found: string[] = [];
  for (const part of parts) {
    if (typeof node !== "object" || node === null || !(part in node)) break;
    node = (node as Record<string, unknown>)[part];
    found.push(part);
  }
  return found.length > 0 ? found.join(".") : null;
}

/** Every message path the files refer to: the namespace of each useTranslations/getTranslations, and each literal key that starts with a message group. */
export function referencedPaths(files: string[], messages: Record<string, unknown>): Set<string> {
  const groups = Object.keys(messages);
  const namespace = /(?:useTranslations|getTranslations)\(\s*(?:\{[^}]*?namespace:\s*)?["']([\w.]+)["']/g;
  const literal = new RegExp(`["'\`]((?:${groups.join("|")})(?:\\.[A-Za-z0-9_-]+)+)`, "g");
  const found = new Set<string>();
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(namespace)) {
      const prefix = existingPrefix(messages, match[1]);
      if (prefix !== null) found.add(prefix);
    }
    for (const match of text.matchAll(literal)) {
      const prefix = existingPrefix(messages, match[1]);
      if (prefix !== null) found.add(prefix);
    }
  }
  return found;
}

/** Drops every path that is inside another path of the list. */
export function minimize(paths: Iterable<string>): string[] {
  const list = [...new Set(paths)].sort();
  return list.filter((candidate) => !list.some((other) => other !== candidate && candidate.startsWith(`${other}.`)));
}

/** At most two segments deep (`landing.landingPortalHero`), so a page that reads many keys of one component gets the component. */
export const MAX_DEPTH = 2;

export function areaPaths(area: AreaName): string[] {
  const shallow = [...referencedPaths(closure(AREA_ROOTS[area]), readMessages("ar"))].map((entry) => entry.split(".").slice(0, MAX_DEPTH).join("."));
  return minimize(shallow);
}

/** Whether `path` is provided by one of the scope's entries (the entry is the path or a part of it). */
export function covers(scope: readonly string[], target: string): boolean {
  return scope.some((entry) => target === entry || target.startsWith(`${entry}.`));
}
