import { writeFileSync } from "node:fs";
import path from "node:path";
import { AREA_ROOTS, areaPaths, minimize, type AreaName } from "./message-scope-analysis";

/** The messages every page needs, whatever its area: the root layout, the error page and the not-found page. */
const SHARED = ["common", "navigation", "errorPage", "notFoundPage"];

const lines: string[] = [];
for (const area of Object.keys(AREA_ROOTS) as AreaName[]) {
  const own = minimize(areaPaths(area)).filter((entry) => !SHARED.some((shared) => entry === shared || entry.startsWith(`${shared}.`)));
  lines.push(`  ${area}: [${own.map((entry) => JSON.stringify(entry)).join(", ")}],`);
}

const file = `/**
 * The message paths each page area sends to the browser, on top of the shared ones (see \`pickMessages\`).
 * Written by \`npx tsx scripts/generate-message-scopes.ts\` from the code of each area and checked by
 * tests/regression-audit.test.ts: run the script again after a page starts to use other messages.
 */
export const SHARED_MESSAGES = ${JSON.stringify(SHARED)} as const;

export const AREA_MESSAGES = {
${lines.join("\n")}
} as const;

export type MessageArea = keyof typeof AREA_MESSAGES;
`;
writeFileSync(path.resolve(import.meta.dirname, "../src/i18n/message-scopes.ts"), file);
console.log(file);
