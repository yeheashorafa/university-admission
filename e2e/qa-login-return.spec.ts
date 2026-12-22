import type { Page } from "@playwright/test";
import { applicationFor, expect, numberOf, qaStaff, test, type QaAccount } from "./qa-helpers";

/** Signs in on the login page that is already open. */
async function signInHere(page: Page, account: QaAccount) {
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(account.email);
  await page.locator("#password").fill(account.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.endsWith("/login"));
}

test("a signed-out employee who opens an application link returns to it after signing in", async ({ page, request }) => {
  const employee = qaStaff("admission_employee");
  const { id } = await applicationFor(request, employee);

  await page.goto(`/ar/admin/applications/${id}`);
  await page.waitForURL(/\/ar\/login\?next=/);
  await signInHere(page, employee);

  await expect(page).toHaveURL(new RegExp(`/ar/admin/applications/${id}$`));
  await expect(page.getByText(numberOf(id)).first()).toBeVisible();
});

test("a signed-out department head who opens an application link returns to it after signing in", async ({ page, request }) => {
  const head = qaStaff("department_head");
  const { id } = await applicationFor(request, head, { status: "forwarded_to_department_head" });

  await page.goto(`/ar/admin/applications/${id}`);
  await page.waitForURL(/\/ar\/login\?next=/);
  await signInHere(page, head);

  await expect(page).toHaveURL(new RegExp(`/ar/admin/applications/${id}$`));
  await expect(page.getByText(numberOf(id)).first()).toBeVisible();
});
