import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import { expectElementsInReadingOrder, expectReadingOrder } from "./reading-order";
import { ACCOUNT_LIST, ar, expect, fromDatabase, qaStaff, signIn, test } from "./qa-helpers";

/** Screenshots of every new or changed dean screen, in Arabic, for the owner to look at. */
const SHOTS = path.resolve(__dirname, "../../qa-artifacts/dean-redesign-2027-01-02");
mkdirSync(SHOTS, { recursive: true });

const WIDTHS = [1440, 375] as const;

async function shoot(page: Page, name: string) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: width === 375 ? 800 : 900 });
    // Reloaded at each width: a page resized after loading keeps the phone drawer open over the content.
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: path.join(SHOTS, `${name}-${width}.png`), fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${name} at ${width}: no sideways scroll`).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
}

/**
 * A picture like the seed database: applications in three faculties, decided, in progress and stalled, each student
 * with a school record whose gender alternates; one student registered without any application.
 */
function seedPicture() {
  fromDatabase(`(function () {
    $cycle = App\\Models\\AdmissionCycle::where('is_active', true)->value('id');
    $type = App\\Models\\ApplicationType::query()->value('id');
    $programs = App\\Models\\Program::where('is_active', true)->whereHas('faculty', fn ($q) => $q->where('is_active', true))
      ->get()->unique('faculty_id')->take(3)->values();
    $plan = [
      [['accepted', 0], ['accepted', 0], ['accepted', 0], ['rejected', 0], ['under_review', 12], ['under_review', 1], ['forwarded_to_department_head', 9], ['submitted', 2]],
      [['accepted', 0], ['rejected', 0], ['under_review', 20], ['returned_for_revision', 10], ['submitted', 0]],
      [['under_review', 1]],
    ];
    $n = 0;
    foreach ($plan as $index => $rows) {
      $program = $programs[$index];
      foreach ($rows as [$status, $daysAgo]) {
        $n++;
        $tag = Illuminate\\Support\\Str::lower(Illuminate\\Support\\Str::random(8));
        $user = App\\Models\\User::factory()->student()->create(['name' => 'qa-seed-'.$tag, 'email' => 'qa-seed-'.$tag.'@example.test']);
        file_put_contents(${JSON.stringify(ACCOUNT_LIST)}, json_encode(['id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'role' => 'student', 'created_at' => now()->toIso8601String()]).PHP_EOL, FILE_APPEND);
        App\\Models\\SecondarySchoolRecord::factory()->create(['user_id' => $user->id, 'gender' => $n % 2 ? 'male' : 'female']);
        $at = now()->subDays($daysAgo)->subHour();
        $application = App\\Models\\Application::factory()->create(['user_id' => $user->id, 'admission_cycle_id' => $cycle, 'program_id' => $program->id, 'application_type_id' => $type, 'status' => $status, 'submitted_at' => $at]);
        $trail = match ($status) {
          'submitted' => ['submitted'],
          'under_review' => ['submitted', 'under_review'],
          'forwarded_to_department_head' => ['submitted', 'under_review', 'forwarded_to_department_head'],
          'returned_for_revision' => ['submitted', 'under_review', 'returned_for_revision'],
          default => ['submitted', 'under_review', 'forwarded_to_department_head', $status],
        };
        $old = 'draft';
        foreach ($trail as $step) {
          App\\Models\\ApplicationStatusHistory::query()->forceCreate(['application_id' => $application->id, 'old_status' => $old, 'new_status' => $step, 'changed_by' => null, 'created_at' => $at, 'updated_at' => $at]);
          $old = $step;
        }
      }
    }
    $tag = Illuminate\\Support\\Str::lower(Illuminate\\Support\\Str::random(8));
    $idle = App\\Models\\User::factory()->student()->create(['name' => 'qa-seed-'.$tag, 'email' => 'qa-seed-'.$tag.'@example.test']);
    file_put_contents(${JSON.stringify(ACCOUNT_LIST)}, json_encode(['id' => $idle->id, 'name' => $idle->name, 'email' => $idle->email, 'role' => 'student', 'created_at' => now()->toIso8601String()]).PHP_EOL, FILE_APPEND);
    Illuminate\\Support\\Facades\\Cache::flush();
    return $n;
  })()`);
}

test.describe.configure({ mode: "serial" });

test.beforeAll(() => {
  seedPicture();
});

test("DEAN-RED-F1 the decided sample agrees with its count and reads count first, on the admin card and the faculties page", async ({ page }) => {
  const admin = qaStaff("admin");
  await signIn(page, admin);
  await page.goto("/ar/admin");
  const card = page.getByTestId("dashboard-card-acceptance_rate");
  await expect(card).toContainText(/\d+ من \d+ طلب(اً)? محسوم|من طلبين محسومين|طلبات محسومة/);
  const sample = card.locator("p", { hasText: "محسوم" });
  await expectReadingOrder(sample, [/\d+/, "من", /\d+|طلبين/]);
  await shoot(page, "admin-home");

  await page.evaluate(() => localStorage.clear());
  await page.context().clearCookies();
  await signIn(page, qaStaff("admission_dean"));
  await page.goto("/ar/admin/dean-reports/academics");
  await expect(page.getByRole("link", { name: ar.admin.deanReports.tabs.academics, exact: true })).toHaveAttribute("aria-current", "page");
  const rate = page.locator('[data-figure="rate"]', { hasText: "محسوم" }).first();
  await expectReadingOrder(rate.locator("span.block").first(), [/\d+/, "من", /\d+|طلبين/]);
  await expectElementsInReadingOrder(rate.locator("[data-progress-rate] bdi"));
  await shoot(page, "faculties");
});
