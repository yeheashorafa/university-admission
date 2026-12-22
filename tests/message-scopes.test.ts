import test from "node:test";
import assert from "node:assert/strict";
import { AREA_MESSAGES, SHARED_MESSAGES } from "../src/i18n/message-scopes";
import { pickMessages } from "../src/i18n/pick-messages";
import { AREA_ROOTS, areaPaths, covers, readMessages, type AreaName } from "../scripts/message-scope-analysis";

const areas = Object.keys(AREA_ROOTS) as AreaName[];

test("every message an area reads is sent to the browser for that area", () => {
  for (const area of areas) {
    const scope = [...SHARED_MESSAGES, ...AREA_MESSAGES[area]];
    const missing = areaPaths(area).filter((path) => !covers(scope, path));
    assert.deepEqual(missing, [], `area "${area}" reads messages its provider does not send`);
  }
});

test("every scoped path exists in both message files", () => {
  for (const locale of ["ar", "en"] as const) {
    const messages = readMessages(locale);
    for (const area of areas) {
      for (const path of [...SHARED_MESSAGES, ...AREA_MESSAGES[area]]) {
        const found = path.split(".").reduce<unknown>((node, key) => (node && typeof node === "object" ? (node as Record<string, unknown>)[key] : undefined), messages);
        assert.notEqual(found, undefined, `${locale}: "${path}" (area ${area}) is not in the message file`);
      }
    }
  }
});

test("pickMessages keeps only the requested paths and leaves the source untouched", () => {
  const source = { a: { x: "1", y: "2" }, b: { c: { d: "3", e: "4" } }, f: "5" };
  const copy = structuredClone(source);

  assert.deepEqual(pickMessages(source, ["a", "b.c.d", "missing.path"]), { a: { x: "1", y: "2" }, b: { c: { d: "3" } } });
  assert.deepEqual(pickMessages(source, ["b.c.d", "b.c.e"]), { b: { c: { d: "3", e: "4" } } });
  assert.deepEqual(source, copy);
});

test("the root layout and every area layout hand their messages to a provider", async () => {
  const { readFileSync } = await import("node:fs");
  const root = readFileSync("src/app/[locale]/layout.tsx", "utf8");
  assert.match(root, /pickMessages\(/);
  assert.doesNotMatch(root, /messages=\{messages\}.*getMessages\(\{ locale \}\)/);

  for (const [file, area] of [
    ["src/app/[locale]/admin/layout.tsx", "admin"],
    ["src/app/[locale]/(student)/layout.tsx", "student"],
    ["src/app/[locale]/(auth)/layout.tsx", "auth"],
    ["src/app/[locale]/programs/layout.tsx", "programs"],
    ["src/app/[locale]/faculties/layout.tsx", "faculties"],
    ["src/app/[locale]/application/layout.tsx", "application"],
    ["src/app/[locale]/unauthorized/layout.tsx", "unauthorized"],
    ["src/app/[locale]/page.tsx", "landing"],
  ]) {
    assert.match(readFileSync(file, "utf8"), new RegExp(`<ScopedMessages area="${area}">`), file);
  }
});
