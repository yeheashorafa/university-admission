import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/** A pale background or a dark text colour needs a `dark:` twin, or it is unreadable in the dark theme. */
function missingDarkVariants(file: string) {
  const source = readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8");
  return [...source.matchAll(/"([^"\n]*)"/g)].flatMap(([, classes]) =>
    [
      ["background", /(?<![\w:/-])bg-(amber|yellow|red|green|emerald)-(50|100)(?![\w-])/, /dark:(hover:)?bg-/],
      ["text", /(?<![\w:/-])text-(amber|yellow|red|green|emerald)-(600|700|800|900)(?![\w-])/, /dark:text-/],
    ]
      .filter(([, light, dark]) => (light as RegExp).test(classes) && !(dark as RegExp).test(classes))
      .map(([kind]) => `${file}: ${kind} in "${classes}"`),
  );
}

test("the student status and dashboard cards follow the dark theme", () => {
  assert.deepEqual(
    [
      "features/status/components/student-required-action.tsx",
      "features/status/components/pledged-documents-card.tsx",
      "components/common/return-reason.tsx",
      "features/student/dashboard/components/current-application-card.tsx",
    ].flatMap(missingDarkVariants),
    [],
  );
});

test("the application wizard steps follow the dark theme", () => {
  assert.deepEqual(
    ["documents", "final-confirmation", "photo", "preferences", "review"]
      .flatMap((step) => missingDarkVariants(`features/application/components/steps/${step}-step.tsx`)),
    [],
  );
});

test("the employee's secondary record review follows the dark theme", () => {
  assert.deepEqual(
    [
      "features/admin/application-details/components/secondary-record-review-card.tsx",
      "features/admin/application-details/page.tsx",
      "features/admin/manual-review/components/manual-review-workflow-queue.tsx",
    ].flatMap(missingDarkVariants),
    [],
  );
});

test("the admin programs header badge follows the dark theme", () => {
  assert.deepEqual(missingDarkVariants("features/admin/programs/components/admin-programs-header.tsx"), []);
});
