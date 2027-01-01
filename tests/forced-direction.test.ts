import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/**
 * Arabic is the primary direction. An element forced left to right reverses any Arabic, date or
 * mixed number inside it, and no test that reads text can see that. Form fields are exempt: an
 * input or textarea forced LTR holds Latin data (an English name, a URL, a seat number) by design.
 *
 * Any other forced direction must be listed here with the reason it is deliberate.
 * The count is per file, so moving lines does not break the test; adding one does.
 */
const DELIBERATE: Record<string, { count: number; why: string }> = {
  "features/admin/dashboard/components/submissions-trend-chart.tsx": { count: 1, why: "time runs left to right; its dates are isolated in <bdi>" },
  "features/admin/dean-reports/registration-svg-charts.tsx": { count: 1, why: "SVG text direction follows the locale (rtl ? rtl : ltr)" },
  "features/admin/programs/components/admin-program-form.tsx": { count: 1, why: "a link URL" },
  "features/auth/verify-otp/components/verify-otp-form.tsx": { count: 3, why: "the email or phone the code went to, the code boxes, the countdown" },
  "features/auth/register/components/register-form.tsx": { count: 2, why: "the English name preview and the verified English name" },
  "features/application/components/secondary-record-stage.tsx": { count: 1, why: "the English name preview" },
  "features/application/components/steps/basic-data-step.tsx": { count: 1, why: "the English name" },
  "features/application/components/steps/review-step.tsx": { count: 1, why: "the English name" },
  "features/programs/details/components/program-content-sections.tsx": { count: 1, why: "English content shown on an Arabic page, marked lang=en" },
  "components/layouts/portal-footer.tsx": { count: 1, why: "a phone number" },
};

const SRC = path.join(__dirname, "../src");
const FORCED = /(?<!\[)\bdir=(?:"ltr"|\{["']ltr["']\})|\bdirection(?::\s*|=)["'{]?\s*(?:rtl\s*\?\s*["']rtl["']\s*:\s*)?["']?ltr|unicode-bidi/g;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return files(full);
    return /\.(tsx|ts|css)$/.test(name) && !/\.test\./.test(name) ? [full] : [];
  });
}

/** Forced left-to-right directions outside form fields, counted per file under src. */
function forcedDirections(): Record<string, number> {
  const found: Record<string, number> = {};
  for (const file of files(SRC)) {
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(FORCED)) {
      const tag = /<([A-Za-z]\w*)[^<]*$/.exec(text.slice(0, match.index))?.[1];
      if (tag === "input" || tag === "textarea") continue;
      const relative = path.relative(SRC, file).split(path.sep).join("/");
      found[relative] = (found[relative] ?? 0) + 1;
    }
  }
  return found;
}

test("no element outside a form field is forced left to right unless listed as deliberate", () => {
  const found = forcedDirections();
  const unexpected = Object.entries(found)
    .filter(([file, count]) => count > (DELIBERATE[file]?.count ?? 0))
    .map(([file, count]) => `${file}: ${count} forced, ${DELIBERATE[file]?.count ?? 0} listed`);
  assert.deepEqual(
    unexpected,
    [],
    "A forced left-to-right direction reverses Arabic, dates and mixed numbers inside it. Isolate the value with <bdi> instead, " +
      "or, if the content is truly Latin (a URL, an email, a phone number), list it in DELIBERATE with the reason.",
  );
});

test("the deliberate list has no stale entries", () => {
  const found = forcedDirections();
  const stale = Object.entries(DELIBERATE)
    .filter(([file, { count }]) => (found[file] ?? 0) < count)
    .map(([file, { count }]) => `${file}: ${found[file] ?? 0} forced, ${count} listed`);
  assert.deepEqual(stale, [], "Lower or remove the entry so the list stays exact.");
});
