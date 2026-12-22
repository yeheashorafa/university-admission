import os from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { APP_URL } from "./e2e/env";

/**
 * The role scenarios, against servers that are already running on the test database (they are started
 * with the BACKEND_ENV values). It never rebuilds the database: the accounts it created are listed in
 * the backend reports folder and removed on purpose afterwards.
 */
export default defineConfig({
  testDir: "./e2e",
  testMatch: /qa-.*\.spec\.ts/,
  outputDir: path.join(os.tmpdir(), "admission-qa-results"),
  workers: 1,
  fullyParallel: false,
  timeout: 240_000,
  expect: { timeout: 30_000 },
  reporter: [["list"], ["json", { outputFile: path.join(os.tmpdir(), "admission-qa-results.json") }]],
  use: { ...devices["Desktop Chrome"], channel: "chrome", baseURL: APP_URL, actionTimeout: 30_000, navigationTimeout: 90_000, screenshot: "only-on-failure", trace: "retain-on-failure" },
});
