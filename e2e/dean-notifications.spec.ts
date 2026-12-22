import { expect, fromDatabase, test } from "./helpers";
import ar from "../src/messages/ar.json";

const PASSWORD = "e2e-Dean-pass-1";

test("the dean is told of the department head's final decision, in Arabic, and sees nothing else", async ({ page }) => {
  const email = `dean${Date.now()}@e2e.test`;
  fromDatabase(`App\\Models\\User::factory()->admissionDean()->create(['email' => '${email}', 'password' => '${PASSWORD}', 'is_active' => true])->id`);
  const head = fromDatabase<number>(`App\\Models\\User::factory()->departmentHead()->create(['is_active' => true])->id`);
  const id = fromDatabase<number>(
    `(function () { $a = App\\Models\\Application::factory()->create(['status' => 'forwarded_to_department_head', 'assigned_reviewer_id' => ${head}]); $a->status = App\\Enums\\ApplicationStatus::Accepted; $a->save(); return $a->id; })()`,
  );

  await page.goto("/ar/login");
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/admin/);

  await page.getByRole("link", { name: ar.admin.sidebar.deanNotifications, exact: true }).first().click();
  await expect(page).toHaveURL(/\/admin\/dean-notifications$/);
  await expect(page.getByText(`قبِل رئيس القسم الطلب رقم ${id}.`)).toBeVisible();
  await expect(page.getByText(/accepted by the department head/i)).toHaveCount(0);
});
