import { expect, fromDatabase, registerStudent, submittedApplication, test } from "./helpers";
import type { Page } from "@playwright/test";
import ar from "../src/messages/ar.json";

const PASSWORD = "e2e-Admin-pass-1";

async function loginAsAdmin(page: Page) {
  const email = `admin${Date.now()}@e2e.test`;
  fromDatabase(`App\\Models\\User::factory()->admin()->create(['email' => '${email}', 'password' => '${PASSWORD}', 'is_active' => true])->id`);
  await page.goto("/ar/login");
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/admin/);
}

test("the administrator opens the programs page from the sidebar", async ({ page }) => {
  await loginAsAdmin(page);
  await page.getByRole("link", { name: ar.admin.sidebar.masterData.programs, exact: true }).first().click();
  await expect(page).toHaveURL(/\/admin\/programs$/);
  await expect(page.getByRole("heading", { level: 1, name: ar.admin.programs.managementTitle })).toBeVisible();
});

test("the administrator cancels a submitted application with a reason", async ({ page, request }) => {
  const id = await submittedApplication(request, await registerStudent(request));
  // An active employee gets the application at once; without one it stays submitted, waiting for a reviewer.
  fromDatabase(`Illuminate\\Support\\Facades\\DB::table('applications')->where('id', ${id})->update(['status' => 'submitted', 'assigned_reviewer_id' => null])`);
  await loginAsAdmin(page);
  await page.goto(`/ar/admin/applications/${id}`);
  await page.getByRole("button", { name: ar.admin.applicationWorkflow.cancelApplication, exact: true }).click();
  await page.locator("#swal-cancel-reason").fill("طلب مكرر");
  await page.getByRole("button", { name: ar.admin.applicationWorkflow.cancelApplicationConfirm, exact: true }).click();
  await expect(page.getByText(ar.admin.applicationWorkflow.cancelApplicationSuccess)).toBeVisible();
  expect(fromDatabase<string>(`App\\Models\\Application::find(${id})->status`)).toBe("cancelled");
});
