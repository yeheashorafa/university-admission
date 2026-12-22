import type { Page } from "@playwright/test";
import { expect, fromDatabase, login, registerStudent, test } from "./helpers";

// Each page area sends the browser only the messages it reads. A page that reads a group
// its provider left out logs MISSING_MESSAGE (next-intl) and prints the bare key.
function watchMessages(page: Page) {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") {
      if (/MISSING_MESSAGE|Could not resolve/i.test(message.text())) problems.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    if (/MISSING_MESSAGE|Could not resolve/i.test(error.message)) problems.push(error.message);
  });
  return problems;
}

async function visit(page: Page, problems: string[], paths: string[]) {
  for (const path of paths) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("body")).not.toContainText("MISSING_MESSAGE");
    expect(problems, `missing messages on ${path}`).toEqual([]);
  }
}

test("public pages find every message in both languages", async ({ page }) => {
  const problems = watchMessages(page);
  for (const locale of ["ar", "en"]) {
    await visit(page, problems, [
      `/${locale}`,
      `/${locale}/login`,
      `/${locale}/register`,
      `/${locale}/forgot-password`,
      `/${locale}/programs`,
      `/${locale}/faculties`,
      `/${locale}/unauthorized`,
      `/${locale}/no-such-page-here`,
    ]);
  }
});

test("the student's pages find every message", async ({ page, request }) => {
  const problems = watchMessages(page);
  const student = await registerStudent(request);
  await login(page, student.email);
  await visit(page, problems, [
    "/ar/dashboard",
    "/ar/notifications",
    "/ar/profile",
    "/ar/documents",
    "/ar/status",
    "/ar/applications",
    "/ar/applications/new",
    "/ar/application",
    "/ar/social-research",
    "/en/dashboard",
    "/en/notifications",
  ]);
});

test("the administrator's pages find every message", async ({ page }) => {
  const problems = watchMessages(page);
  const email = `scopes${Date.now()}@e2e.test`;
  fromDatabase(`App\\Models\\User::factory()->admin()->create(['email' => '${email}', 'password' => 'e2e-Admin-pass-1', 'is_active' => true])->id`);
  await page.goto("/ar/login");
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("e2e-Admin-pass-1");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/admin/);
  await visit(page, problems, [
    "/ar/admin",
    "/ar/admin/notifications",
    "/ar/admin/programs",
    "/ar/admin/reports",
    "/en/admin",
    "/en/admin/notifications",
  ]);
});
