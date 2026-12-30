import {
  advanceTo, api, ar, confirmAndSubmit, expect, fillSecondaryStage, fillStep, fromDatabase, goNext,
  login, nextButton, registerStudent, saveRecord, stepHeading, submittedApplication, test,
} from "./helpers";
import { EMPLOYEE } from "./env";
import { assignToSharedEmployee } from "./student-helpers";

const preferences = ar.application.preferences;

test("scenario_12 the preliminary programs equal the eligibility computed from the database", async ({ page, request }) => {
  const student = await registerStudent(request);
  await saveRecord(request, student, 70);
  const expected = fromDatabase<{ name: string; faculty: string; open: boolean }[]>(
    `(function () {
      $branch = App\\Models\\SecondarySchoolRecord::latest('id')->value('branch_id');
      $cycle = App\\Models\\AdmissionCycle::where('is_active', true)->value('id');
      return App\\Models\\Program::with(['faculty', 'admissionThresholds'])->get()->map(function ($program) use ($branch, $cycle) {
        $matching = $program->admissionThresholds->where('branch_id', $branch)->where('gender', 'female');
        $threshold = $matching->firstWhere('admission_cycle_id', $cycle) ?? $matching->firstWhere('admission_cycle_id', null);
        return ['name' => $program->getTranslation('name', 'ar'), 'faculty' => $program->faculty->getTranslation('name', 'ar'), 'open' => $threshold !== null && 70 >= (float) $threshold->min_average_percent];
      })->values();
    })()`,
  );
  expect(expected.some((program) => program.open)).toBeTruthy();
  expect(expected.some((program) => !program.open)).toBeTruthy();

  await login(page, student.email);
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "70");
  await advanceTo(page, "رغبات");
  await expect(page.getByTestId("provisional-banner")).toContainText(preferences.provisionalTitle);

  for (const faculty of ["كلية الآداب", "كلية الهندسة", "كلية التربية"]) {
    const inFaculty = expected.filter((program) => program.faculty === faculty);
    const names = (open: boolean) => inFaculty.filter((program) => program.open === open).map((program) => program.name).sort();
    await page.getByRole("button", { name: faculty, exact: true }).click();

    const openCards = page.getByRole("button", { name: preferences.addToPreference, exact: true }).locator("xpath=../..").locator("h4");
    const closedCards = page.getByTestId("rejected-program").locator("h4");
    await expect.poll(async () => (await openCards.allInnerTexts()).sort(), { message: `${faculty}: open` }).toEqual(names(true));
    await expect.poll(async () => (await closedCards.allInnerTexts()).sort(), { message: `${faculty}: closed` }).toEqual(names(false));
  }
});

test("scenario_13 a mistake unrelated to eligibility does not report a change of eligibility", async ({ page, request }) => {
  const student = await registerStudent(request);
  await saveRecord(request, student);
  await login(page, student.email);
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "91");
  await advanceTo(page, "ولي الأمر");
  await fillStep(page);
  await page.locator('input[placeholder*="059"]').first().fill("123");
  const refused = page.waitForResponse((response) => response.status() === 422);
  await nextButton(page).click();
  const { errors } = (await (await refused).json()) as { errors: Record<string, string[]> };

  // The guardian step stays, with the server's message about the phone and none about eligibility.
  expect(errors.guardian_phone).toBeTruthy();
  await expect(page.getByText(errors.guardian_phone[0]).first()).toBeVisible();
  await expect(stepHeading(page)).toContainText("ولي الأمر");
  await expect(page.getByText(preferences.eligibilityRejected)).toHaveCount(0);
});

test("scenario_15 typed data is submitted in the same session, without a reload", async ({ page, request }) => {
  const student = await registerStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  let reloads = 0;
  await page.waitForLoadState("networkidle");
  page.on("load", () => (reloads += 1));

  await fillSecondaryStage(page, "91");
  await advanceTo(page, "الاعتماد النهائي");
  await confirmAndSubmit(page);

  expect(reloads).toBe(0);
  const applications = await api<{ data: { status: string }[] } | { status: string }[]>(request, "get", "/student/applications", student.token);
  const list = Array.isArray(applications) ? applications : applications.data;
  expect(["submitted", "under_review"]).toContain(list[0].status);
});

test("scenario_18 a draft keeps what was entered after a reload", async ({ page, request }) => {
  const student = await registerStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "91");
  await advanceTo(page, "بيانات العنوان");
  const draftUrl = page.url();
  expect(draftUrl).toContain("id=");

  await page.reload();
  await page.waitForLoadState("networkidle");
  // Unconfirmed data is shown again first, with the saved values.
  await expect(page.locator("#stage-average")).toHaveValue("91");
  await page.getByTestId("secondary-stage").locator('button[type="submit"]').click();
  // The wizard opens at step 1 again. Next alone, typing nothing, only passes if the data is still there.
  while (!(await stepHeading(page).innerText()).includes("ولي الأمر")) await goNext(page);
  await expect(page.locator('input[type="text"]:visible').first()).toHaveValue("سامي حداد");
  await expect(page.locator('input[placeholder*="059"]').first()).toHaveValue("0599000111");
});

test("scenario_19 a returned application shows the reason, is corrected and resubmitted", async ({ page, request }) => {
  const student = await registerStudent(request);
  const id = await submittedApplication(request, student);
  assignToSharedEmployee(id);
  const staff = await api<{ access_token: string }>(request, "post", "/auth/login", null, { data: EMPLOYEE });
  await api(request, "post", `/admission_employee/applications/${id}/secondary-record/return`, staff.access_token, {
    data: { fields: ["average"], decision_reason: "الشهادة تُظهر 87.5" },
  });

  await login(page, student.email);
  await page.goto("/ar/applications");
  await expect(page.getByText("الشهادة تُظهر 87.5")).toBeVisible();
  await page.goto(`/ar/status/${id}`);
  // The reason is on this page twice on purpose: what to do now, and the entry in the history.
  const action = page.getByTestId("return-reason");
  await expect(action.getByText("الشهادة تُظهر 87.5")).toBeVisible();
  await expect(action.getByText(ar.admin.secondaryRecordReview.returnFields.average)).toBeVisible();
  // Neither place shows the student the sentence the server composed.
  await expect(page.getByText("Secondary school data to correct")).toHaveCount(0);

  await page.getByRole("link", { name: ar.studentStatusWorkflow.editApplication }).click();
  await page.waitForURL(new RegExp(`/application\\?id=${id}`));
  await fillSecondaryStage(page, "87.5");
  await advanceTo(page, "الاعتماد النهائي");
  await confirmAndSubmit(page);

  const application = await api<{ status: string; average?: number | string }>(request, "get", `/student/applications/${id}`, student.token);
  expect(application.status).toBe("under_review");
  const saved = fromDatabase<string>(`App\\Models\\Application::find(${id})->user->secondarySchoolRecord->average`);
  expect(Number(saved)).toBe(87.5);
});

