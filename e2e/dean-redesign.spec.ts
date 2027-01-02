import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import { expectElementsInReadingOrder, expectReadingOrder } from "./reading-order";
import { ACCOUNT_LIST, api, ar, expect, fromDatabase, qaStaff, signIn, test, tokenOf } from "./qa-helpers";
import { sentenceText } from "./dean-text";
import { facultiesAnswer, notStartedCount, overviewAnswer, overviewFigures, sortFaculties, type FacultySort } from "../src/features/admin/dean-reports/answer-sentences";
import type { DeanFacultySummary, DeanGenderReport, DeanRegistrationReport, DeanStalledReport } from "../src/services/dean-reports.service";

/** Screenshots of every new or changed dean screen, in Arabic, for the owner to look at. */
const SHOTS = path.resolve(__dirname, "../../qa-artifacts/dean-redesign-2027-01-02");
mkdirSync(SHOTS, { recursive: true });

const WIDTHS = [1440, 375] as const;

async function shoot(page: Page, name: string, prepare?: () => Promise<void>) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: width === 375 ? 800 : 900 });
    // Reloaded at each width: a page resized after loading keeps the phone drawer open over the content.
    await page.reload();
    await page.waitForLoadState("networkidle");
    await prepare?.();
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
  // The faculties page is a table since F3; the sample reads count first there too.
  const rate = page.locator('tr [data-figure="rate"]', { hasText: "محسوم" }).first();
  await expectReadingOrder(rate.locator("[data-rate-count]"), [/\d+/, "من", /\d+|طلبين/, /\d+/]);
  await expectElementsInReadingOrder(rate.locator("[data-progress-rate] bdi"));
});

test("DEAN-RED-OV-1 the overview answers in one sentence, with four figures, attention without links and the gender ring", async ({ page, request }) => {
  const dean = qaStaff("admission_dean");
  const token = await tokenOf(request, dean);
  const registration = await api<DeanRegistrationReport>(request, "get", "/admission_dean/reports/registration", token);
  const faculties = await api<DeanFacultySummary[]>(request, "get", "/admission_dean/reports/faculties", token);
  const stalled = await api<DeanStalledReport>(request, "get", "/admission_dean/reports/applications/stalled", token);
  const gender = await api<DeanGenderReport>(request, "get", "/admission_dean/reports/gender", token);
  const sums = overviewFigures(faculties);
  const parts = overviewAnswer({ registered: registration.funnel.students_registered, ...sums, stalled: stalled.stalled_total, thresholdDays: stalled.threshold_days });
  expect(parts.map((part) => part.key)).toEqual(["overview.answer.openingAccepted", "overview.answer.stalledSome"]);

  await signIn(page, dean);
  await page.goto("/ar/admin/dean-reports");
  const answer = page.locator("[data-answer]");
  await expect(answer).toHaveText(sentenceText(parts));
  // Each number is drawn before the noun after it, and the clauses read right to left.
  await expectReadingOrder(answer, [/\d+/, /طالب|طلاب/, /\d+/, /طلب/, /\d+/, /طلب/, /\d+/, "من", /\d+/, /طلب/, /\d+/, /أيام|يوم/]);

  const figures = page.locator("main section").first().locator("article");
  await expect(figures).toHaveCount(4);
  const values = [registration.funnel.students_registered, sums.submitted, sums.accepted, sums.inProgress];
  for (const [index, value] of values.entries()) await expect(figures.nth(index).locator("p").nth(1)).toHaveText(String(value));

  const attention = page.locator("[data-attention]");
  await expect(attention.locator("a")).toHaveCount(0);
  await expect(attention.locator('[data-item="stalled"] [data-value]')).toHaveText(String(stalled.stalled_total));
  await expectReadingOrder(attention.locator('[data-item="stalled"] > p'), [/[\u0621-\u064a]+/, /\d+/, /أيام|يوم/, /\d+/]);
  await expectElementsInReadingOrder(attention.locator("[data-holder]"));
  for (const holder of ["employee", "department_head", "student"] as const) {
    const row = attention.locator(`[data-holder="${holder}"]`);
    await expect(row.locator("bdi")).toHaveText(String(stalled.by_responsible[holder]));
    await expectReadingOrder(row, ["عند", /\d+/]);
  }
  await expect(attention.locator('[data-item="notStarted"] [data-value]')).toHaveText(String(notStartedCount(registration)));
  await expectReadingOrder(attention.locator('[data-item="notStarted"] > p'), [/[\u0621-\u064a]+/, /\d+/]);

  const ring = page.locator("[data-gender]");
  for (const key of ["male", "female"] as const) {
    const row = ring.locator(`[data-gender-row="${key}"]`);
    await expect(row.locator("td").nth(1)).toHaveText(String(gender.applicants[key]));
    const share = String(Math.round((gender.applicants[key] / gender.applicants.total) * 1000) / 10);
    // Label, then the count, then the share: the two numbers are adjacent cells, so each is named exactly.
    await expectReadingOrder(row, [ar.admin.deanReports.gender[key], String(gender.applicants[key]), share]);
  }
  await shoot(page, "overview");

  await page.goto("/en/admin/dean-reports");
  await expect(page.locator("[data-answer]")).toHaveText(sentenceText(parts, "en"));
  await page.goto("/ar/admin/dean-reports");
});

test("DEAN-RED-HOME-1 the dean home counts applications without drafts and the stalled ones by the shared definition", async ({ page, request }) => {
  const dean = qaStaff("admission_dean");
  const token = await tokenOf(request, dean);
  const stalled = await api<DeanStalledReport>(request, "get", "/admission_dean/reports/applications/stalled", token);
  await signIn(page, dean);
  await page.goto("/ar/admin");
  const card = page.locator("[data-overdue]");
  await expect(card.locator("p").nth(1)).toHaveText(String(stalled.stalled_total));
  await expect(card.locator("p").first()).toHaveText(`طلبات متوقفة أكثر من ${stalled.threshold_days} أيام`);
  await expectReadingOrder(card.locator("p").first(), ["أكثر من", /\d+/, "أيام"]);
  await expect(card).toContainText(ar.admin.deanDashboard.overdueScope);
  await expect(page.locator("main")).toContainText(ar.admin.deanDashboard.totalScope);

  // «أين تتوقف الطلبات»: the open stages add up to every application in progress, the student's stage included.
  const open = ["submitted", "head", "review", "returned"];
  const counts = await Promise.all(open.map(async (key) => Number(await page.locator(`[data-stage="${key}"] p`).nth(1).innerText())));
  expect(counts.reduce((sum, count) => sum + count, 0)).toBe(stalled.open_total);
  const returned = page.locator('[data-waiting="returned"]');
  await expect(returned).toContainText(ar.admin.deanReports.pipeline.returned);
  await expect(returned).toContainText(ar.admin.deanReports.overview.attention.stalledAt.student);
  await expectReadingOrder(returned, [ar.admin.deanReports.pipeline.returned, /\d+/]);
  await shoot(page, "dean-home");

  // The age bands on the performance page: the threshold in the labels, and the top band equal to the stalled total.
  await page.goto("/ar/admin/dean-reports/performance");
  await page.getByText(ar.admin.deanReports.figures.advanced).click();
  const labels = page.locator('[data-chart="columns"] [data-label]');
  await expect(labels).toHaveText(["أقل من 3 أيام", "من 3 إلى 7 أيام", "أكثر من 7 أيام"]);
  await expect(page.locator('[data-chart="columns"] [data-value]').nth(2)).toHaveText(String(stalled.stalled_total));
  for (const label of await labels.all()) await expectReadingOrder(label, [/[\u0621-\u064a]+/, /\d+/, /أيام/]);
  await shoot(page, "performance-age", () => page.locator("[data-advanced]").evaluate((details) => details.setAttribute("open", "")));
});

test("DEAN-RED-ADM-1 the admin card «متوقفة» is the stalled count, with the day count from the server", async ({ page, request }) => {
  const dean = await tokenOf(request, qaStaff("admission_dean"));
  const stalled = await api<DeanStalledReport>(request, "get", "/admission_dean/reports/applications/stalled", dean);
  await signIn(page, qaStaff("admin"));
  await page.goto("/ar/admin");
  const card = page.getByTestId("dashboard-card-overdue");
  await expect(card.locator("p").first()).toHaveText("متوقفة");
  await expect(card.locator("p").nth(1)).toHaveText(String(stalled.stalled_total));
  const hint = card.locator("p").nth(3);
  await expect(hint).toHaveText(`بلا تغيير فعلي في الحالة لأكثر من ${stalled.threshold_days} أيام`);
  await expectReadingOrder(hint, ["لأكثر من", /\d+/, "أيام"]);
  await shoot(page, "admin-home");
});

const arName = (row: { label: string | null; label_ar: string | null }) => row.label_ar || row.label || "—";

test("DEAN-RED-FAC-1 the faculties page answers, sorts by every column, reads count first, and names the faculties without applications", async ({ page, request }) => {
  const dean = qaStaff("admission_dean");
  const token = await tokenOf(request, dean);
  const faculties = await api<DeanFacultySummary[]>(request, "get", "/admission_dean/reports/faculties", token);
  const stalled = await api<DeanStalledReport>(request, "get", "/admission_dean/reports/applications/stalled", token);
  const withApplications = faculties.filter((row) => row.applications > 0);

  await signIn(page, dean);
  await page.goto("/ar/admin/dean-reports/academics");
  const answer = page.locator("[data-answer]");
  await expect(answer).toHaveText(sentenceText(facultiesAnswer(faculties, stalled.threshold_days, arName)));
  await expectReadingOrder(answer, [/\d+/, "كليات", /\d+/, "كلية"]);
  await expectReadingOrder(answer, ["الجامعة", /\d+/, "من", /\d+/, /\d+/]);

  const rows = page.locator("table[data-faculties] tbody tr");
  await expect(rows).toHaveCount(withApplications.length);
  await expect(rows.first()).toHaveAttribute("data-faculty", String(withApplications[0].faculty_id));
  const headers: Array<[FacultySort["column"], string]> = [
    ["name", "الكلية"], ["applications", "الطلبات"], ["decided", "المحسومة"], ["accepted", "المقبولون"], ["rate", "نسبة القبول"], ["stalled", "بلا حركة"],
  ];
  let current: FacultySort = { column: "applications", direction: "desc" };
  for (const [column, label] of headers) {
    const header = page.locator("table[data-faculties] thead th", { hasText: label });
    for (let click = 0; click < 2; click += 1) {
      await header.locator("button").click();
      current = current.column === column
        ? { column, direction: current.direction === "asc" ? "desc" : "asc" }
        : { column, direction: column === "name" ? "asc" : "desc" };
      await expect(header).toHaveAttribute("aria-sort", current.direction === "asc" ? "ascending" : "descending");
      const expected = sortFaculties(withApplications, current, arName, "ar").map((row) => String(row.faculty_id));
      await expect.poll(() => rows.evaluateAll((all) => all.map((row) => row.getAttribute("data-faculty"))), { message: `${column} ${current.direction}` }).toEqual(expected);
    }
  }

  const cell = page.locator('tr [data-figure="rate"]', { hasText: "محسوم" }).first();
  await expectReadingOrder(cell.locator("[data-rate-count]"), [/\d+/, "من", /\d+|طلبين/, /\d+/]);
  await expectElementsInReadingOrder(cell.locator("[data-progress-rate] bdi"));

  const line = page.locator("[data-empty-line]");
  await expect(line.locator("a")).toHaveCount(faculties.length - withApplications.length);
  await expectReadingOrder(line, ["كليات", /\d+/]);
  await expectElementsInReadingOrder(line.locator("a"));

  await page.reload();
  await shoot(page, "faculties");
  await rows.first().locator("a").click();
  await expect(page).toHaveURL(new RegExp(`/ar/admin/dean-reports/academics/${withApplications[0].faculty_id}$`));
});

test("DEAN-RED-FAC-2 on a phone each faculty is a card, count first, with no sideways scroll", async ({ page }) => {
  await signIn(page, qaStaff("admission_dean"));
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/ar/admin/dean-reports/academics");
  await expect(page.locator("table[data-faculties]")).toBeHidden();
  const cards = page.locator("[data-faculty-card]");
  await expect(cards.first()).toBeVisible();
  const rate = cards.locator('[data-figure="rate"]', { hasText: "محسوم" }).first();
  await expectReadingOrder(rate.locator("[data-rate-count]"), [/\d+/, "من", /\d+|طلبين/, /\d+/]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
