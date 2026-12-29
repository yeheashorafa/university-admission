import type { Page } from "@playwright/test";
import {
  advanceTo, api, ar, confirmAndSubmit, expect, fillSecondaryStage, fixture, fromDatabase, goNext, login, nextButton, registerStudent, saveRecord,
  stepHeading, submitButton, submittedApplication, test,
} from "./helpers";
import { EMPLOYEE } from "./env";
import { applicationOf, attachedTo, createDraft, rawPost, registerImportedStudent, userId, assignToSharedEmployee } from "./student-helpers";

const count = (email: string) => fromDatabase<number>(`App\\Models\\Application::where('user_id', ${userId(email)})->count()`);

test("item 15 the final step refuses to submit until both declarations are ticked, then submits", async ({ page, request }) => {
  const student = await registerStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "91");
  await advanceTo(page, "الاعتماد النهائي");
  if (await submitButton(page).isEnabled()) {
    await submitButton(page).click();
    await expect(page.locator("[data-sonner-toast]", { hasText: ar.application.wizard.confirmationRequired })).toBeVisible();
  }
  expect(applicationOf(student.email)!.status).toBe("draft");
  await confirmAndSubmit(page);
  expect(["submitted", "under_review"]).toContain(applicationOf(student.email)!.status);
});

test("item 15 a missing preference and a missing field stop the wizard with a clear message", async ({ page, request }) => {
  const student = await registerStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "91");
  await advanceTo(page, "ولي الأمر");
  await nextButton(page).click();
  await expect(page.locator("[data-sonner-toast]", { hasText: ar.application.wizard.requiredFields })).toBeVisible();
  await expect(stepHeading(page)).toContainText("ولي الأمر");
  await advanceTo(page, "رغبات");
  await nextButton(page).click();
  await expect(page.locator("[data-sonner-toast]", { hasText: "رغبة واحدة على الأقل" })).toBeVisible();
});

test("item 15 the server refuses an empty draft", async ({ request }) => {
  const student = await registerStudent(request);
  await saveRecord(request, student);
  const id = await createDraft(request, student);
  const response = await rawPost(request, `/student/applications/${id}/submit`, student.token);
  expect(response.status()).toBe(422);
  expect(applicationOf(student.email)!.status).toBe("draft");
});

const applicationNumber = (id: number) => fromDatabase<string>(`App\\Models\\Application::find(${id})->application_number`);

/** The student with a submitted application is told so on the application page, instead of getting a form. */
async function expectSubmittedNotice(page: Page, id: number) {
  const notice = page.getByTestId("submitted-application-notice");
  await expect(notice).toContainText(`لديك طلب مقدَّم برقم ${applicationNumber(id)}، لا يمكن تعديل بيانات الثانوية الآن.`);
  await expect(notice.getByRole("link")).toHaveAttribute("href", `/ar/status/${id}`);
  await expect(page.getByTestId("secondary-stage")).toHaveCount(0);
  await expect(page.locator('[data-sonner-toast][data-type="error"]')).toHaveCount(0);
}

test("item 16 typed data and a submitted application: a notice and a link, no form and no error", async ({ page, request }) => {
  const student = await registerStudent(request);
  const id = await submittedApplication(request, student);
  const cycle = fromDatabase<number>("App\\Models\\AdmissionCycle::where('is_active', true)->value('id')");
  const type = fromDatabase<number>("App\\Models\\ApplicationType::query()->value('id')");
  const response = await rawPost(request, "/student/applications", student.token, { admission_cycle_id: cycle, application_type_id: type });
  expect(response.status()).toBe(422);

  await login(page, student.email);
  for (const url of ["/ar/application", `/ar/application?id=${id}`]) {
    await page.goto(url);
    await page.waitForLoadState("networkidle");
    await expectSubmittedNotice(page, id);
  }
  await page.getByTestId("submitted-application-notice").getByRole("link").click();
  await page.waitForURL(new RegExp(`/ar/status/${id}`));
  expect(count(student.email)).toBe(1);
});

test("item 16 an imported record and a submitted application: the same notice", async ({ page, request }) => {
  const student = await registerImportedStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  await page.getByTestId("secondary-stage").locator("button").last().click();
  await expect(page.getByTestId("secondary-stage")).toBeHidden();
  await advanceTo(page, "الاعتماد النهائي");
  await confirmAndSubmit(page);
  const id = applicationOf(student.email)!.id;
  await page.goto("/ar/application");
  await page.waitForLoadState("networkidle");
  await expectSubmittedNotice(page, id);
});

test("item 17 My Applications shows the status and tracking shows the return reason", async ({ page, request }) => {
  const student = await registerStudent(request);
  const id = await submittedApplication(request, student);
  await login(page, student.email);
  await page.goto("/ar/applications");
  await expect(page.locator(`a[href$="/status/${id}"]`)).toBeVisible();
  await expect(page.getByText(/قيد المراجعة|تم التقديم|مقدم|مُقدَّم/).first()).toBeVisible();
  await page.goto(`/ar/status/${id}`);
  await expect(page.getByText(ar.studentStatusWorkflow.returnReasonTitle)).toHaveCount(0);

  assignToSharedEmployee(id);
  const staff = await api<{ access_token: string }>(request, "post", "/auth/login", null, { data: EMPLOYEE });
  await api(request, "post", `/admission_employee/applications/${id}/request-revision`, staff.access_token, { data: { decision_reason: "صورة الشهادة غير واضحة" } });
  await page.reload();
  await expect(page.getByText("صورة الشهادة غير واضحة").first()).toBeVisible();
  await page.goto("/ar/applications");
  await expect(page.getByText("صورة الشهادة غير واضحة")).toBeVisible();
});

test("item 18 a returned application is opened with the edit button, changed and submitted again", async ({ page, request }) => {
  const student = await registerStudent(request);
  const id = await submittedApplication(request, student);
  assignToSharedEmployee(id);
  const staff = await api<{ access_token: string }>(request, "post", "/auth/login", null, { data: EMPLOYEE });
  await api(request, "post", `/admission_employee/applications/${id}/request-revision`, staff.access_token, { data: { decision_reason: "صحح العنوان" } });
  await login(page, student.email);
  await page.goto(`/ar/status/${id}`);
  await page.getByRole("link", { name: ar.studentStatusWorkflow.editApplication }).click();
  await page.waitForURL(new RegExp(`/application\\?id=${id}`));
  await page.getByTestId("secondary-stage").locator("button").last().click();
  await expect(page.getByTestId("secondary-stage")).toBeHidden();
  await advanceTo(page, "الاعتماد النهائي");
  await confirmAndSubmit(page);
  expect(applicationOf(student.email)).toEqual({ id, status: "under_review" });
  expect(count(student.email)).toBe(1);
});

test("item 19 every pledged document is uploaded from the status page after submission", async ({ page, request }) => {
  const student = await registerImportedStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  await page.getByTestId("secondary-stage").locator("button").last().click();
  await expect(page.getByTestId("secondary-stage")).toBeHidden();
  await advanceTo(page, "المستندات");
  // Pledge all three here: the helper that walks the steps would upload the certificate.
  await page.getByRole("button", { name: ar.application.steps.documents.pledgeAll }).click();
  await goNext(page);
  await advanceTo(page, "الاعتماد النهائي");
  await confirmAndSubmit(page);
  const id = applicationOf(student.email)!.id;

  await page.goto(`/ar/status/${id}`);
  const card = page.getByTestId("pledged-documents");
  await expect(card.getByRole("listitem")).toHaveCount(3);
  for (const remaining of [2, 1, 0]) {
    await card.locator('input[type="file"]').first().setInputFiles(fixture("certificate.pdf"));
    await expect(card.getByRole("listitem")).toHaveCount(remaining);
  }
  expect(attachedTo(id).map((d) => d.type)).toEqual(expect.arrayContaining(["high_school_certificate", "national_id_front", "national_id_back"]));
});
