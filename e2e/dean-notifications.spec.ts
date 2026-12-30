import { expect, fromDatabase, test } from "./helpers";
import ar from "../src/messages/ar.json";

const PASSWORD = "e2e-Dean-pass-1";

test("the dean gets one daily summary of the final decisions, in Arabic, and sees nothing else", async ({ page }) => {
  const email = `dean${Date.now()}@e2e.test`;
  fromDatabase(`App\\Models\\User::factory()->admissionDean()->create(['email' => '${email}', 'password' => '${PASSWORD}', 'is_active' => true])->id`);
  const head = fromDatabase<number>(`App\\Models\\User::factory()->departmentHead()->create(['is_active' => true])->id`);
  const id = fromDatabase<number>(
    `(function () { $a = App\\Models\\Application::factory()->create(['status' => 'forwarded_to_department_head', 'assigned_reviewer_id' => ${head}, 'program_id' => App\\Models\\Program::query()->value('id')]); $a->status = App\\Enums\\ApplicationStatus::Accepted; $a->save(); return $a->id; })()`,
  );

  // The notice is one summary for the day, not one per decision.
  fromDatabase(`(function () { Illuminate\\Support\\Facades\\Artisan::call('dean:daily-summary'); return 0; })()`);

  await page.goto("/ar/login");
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/admin/);

  await page.getByRole("link", { name: ar.admin.sidebar.deanNotifications, exact: true }).first().click();
  await expect(page).toHaveURL(/\/admin\/dean-notifications$/);
  await expect(page.getByText(/القرارات النهائية لهذا اليوم: \d+ مقبول، \d+ مرفوض\./).first()).toBeVisible();
  await expect(page.getByText(`رقم ${id}`)).toHaveCount(0);
  await expect(page.getByText(/accepted by the department head/i)).toHaveCount(0);
});
