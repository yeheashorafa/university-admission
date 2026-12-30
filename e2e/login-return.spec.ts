import { STUDENT_PASSWORD } from "./env";
import { expect, fromDatabase, registerStudent, submittedApplication, test } from "./helpers";
import type { Page } from "@playwright/test";

/** Signs in on the login page that is already open. */
async function signInHere(page: Page, email: string) {
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(STUDENT_PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.endsWith("/login"));
}

test("a signed-out student who opens the application link returns to it after signing in", async ({ page, request }) => {
  const student = await registerStudent(request);
  const id = await submittedApplication(request, student);
  const number = fromDatabase<string>(`App\\Models\\Application::find(${id})->application_number`);

  await page.goto(`/ar/applications/${id}/status`);
  await page.waitForURL(/\/ar\/login/);
  await signInHere(page, student.email);

  // Registering through the API saves its request language (English) on the account, and signing in opens it.
  await expect(page).toHaveURL(new RegExp(`/en/applications/${id}/status$`));
  await expect(page.getByText(number).first()).toBeVisible();
});

test("an outside address in next is ignored and the student reaches the dashboard", async ({ page, request }) => {
  const student = await registerStudent(request);
  for (const next of ["https://example.com/ar/dashboard", "//example.com/ar/dashboard"]) {
    await page.goto(`/ar/login?next=${encodeURIComponent(next)}`);
    await signInHere(page, student.email);
    await expect(page, next).toHaveURL("/en/dashboard");
    // A request still in flight would write the session back after it is cleared.
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => localStorage.clear());
    await page.context().clearCookies();
  }
});
