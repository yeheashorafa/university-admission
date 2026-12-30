import os from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { API_URL, APP_URL, BACKEND_DIR, BACKEND_ENV } from "./e2e/env";

export default defineConfig({
  testDir: "./e2e",
  outputDir: path.join(os.tmpdir(), "admission-e2e-results"),
  globalSetup: "./e2e/global-setup.ts",
  // One database and one dev server: the scenarios run one after another.
  workers: 1,
  fullyParallel: false,
  timeout: 240_000,
  expect: { timeout: 30_000 },
  reporter: [["list"]],
  use: {
    ...devices["Desktop Chrome"],
    channel: "chrome",
    baseURL: APP_URL,
    actionTimeout: 30_000,
    navigationTimeout: 90_000,
    screenshot: "only-on-failure",
    // Keeps the console and network of a failed run: a page that never hydrates leaves nothing on screen.
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "php artisan serve --host=127.0.0.1 --port=8010 --no-reload",
      cwd: BACKEND_DIR,
      env: BACKEND_ENV,
      url: `${API_URL}/api/health`,
      reuseExistingServer: false,
    },
    {
      // A production build: over the whole suite the dev server grew until the system killed it for memory.
      command: "npm run build && npm run start -- -H 127.0.0.1 -p 3010",
      // Without this the app falls back to the production API.
      env: { NEXT_PUBLIC_API_URL: API_URL },
      url: `${APP_URL}/ar/login`,
      reuseExistingServer: false,
      timeout: 420_000,
    },
  ],
});
