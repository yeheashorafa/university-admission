import test from "node:test";
import assert from "node:assert/strict";
import { switchTheme } from "../src/components/shared/theme-toggle";

test("the theme button tells next-themes, so toasts follow the chosen theme", () => {
  const classes = new Set<string>();
  const storage = new Map<string, string>();
  const events: string[] = [];
  Object.assign(globalThis, {
    document: {
      cookie: "",
      documentElement: {
        classList: { toggle: (name: string, on: boolean) => (on ? classes.add(name) : classes.delete(name)) },
      },
    },
    localStorage: { setItem: (key: string, value: string) => storage.set(key, value) },
    window: { dispatchEvent: (event: Event) => events.push(event.type) },
  });

  const told: string[] = [];
  switchTheme("dark", (theme) => told.push(theme));
  assert.deepEqual(told, ["dark"]);
  assert.ok(classes.has("dark"));
  assert.equal(storage.get("theme"), "dark");

  switchTheme("light", (theme) => told.push(theme));
  assert.deepEqual(told, ["dark", "light"]);
  assert.ok(!classes.has("dark"));
  assert.deepEqual(events, ["theme-change", "theme-change"]);
});
