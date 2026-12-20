import type { Page } from "@playwright/test";
import {
  advanceTo, api, ar, expect, fillSecondaryStage, fillStep, fromDatabase, goNext, login, registerStudent, saveRecord, stepHeading, test,
} from "./helpers";
import { applicationOf, createDraft, registerImportedStudent, userId } from "./student-helpers";

const record = (email: string) =>
  fromDatabase<{ source: string; verification_status: string; average: string }>(
    `(function () { $r = App\\Models\\SecondarySchoolRecord::where('user_id', ${userId(email)})->first(); return ['source' => $r->source->value, 'verification_status' => $r->verification_status->value, 'average' => (string) $r->average]; })()`,
  );

const previous = (page: Page) => page.getByRole("button", { name: ar.application.wizard.previous, exact: true });

test("item 05 manual entry of the secondary school data is saved as unconfirmed", async ({ page, request }) => {
  const student = await registerStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "88.5");
  await expect(stepHeading(page)).toBeVisible();
  const saved = record(student.email);
  expect(saved.verification_status).toBe("unconfirmed");
  expect(Number(saved.average)).toBe(88.5);
});

test("item 05 an imported record is shown read only and leads into the wizard", async ({ page, request }) => {
  const student = await registerImportedStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  const stage = page.getByTestId("secondary-stage");
  await expect(stage).toContainText("92.5");
  await expect(stage.locator("input:not([readonly]):not([disabled]), select:not([disabled])")).toHaveCount(0);
  await expect(stage.getByTestId("unconfirmed-notice")).toHaveCount(0);
  await stage.locator("button").last().click();
  await expect(stage).toBeHidden();
  await expect(stepHeading(page)).toBeVisible();
  expect(record(student.email).verification_status).toBe("confirmed");
});

test("item 06 refused programs cannot be chosen, in the page or through the server", async ({ page, request }) => {
  const student = await registerStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "70");
  await advanceTo(page, "رغبات");
  await page.getByRole("button", { name: "كلية الهندسة", exact: true }).click();
  const refused = page.getByTestId("rejected-program");
  await expect(refused.first()).toBeVisible();
  await expect(refused.getByRole("button")).toHaveCount(0);

  const id = applicationOf(student.email)!.id;
  const cycle = fromDatabase<number>("App\\Models\\AdmissionCycle::where('is_active', true)->value('id')");
  const eligible = (await api<{ eligible_program_ids: number[] }>(request, "get", `/student/eligibility?admission_cycle_id=${cycle}`, student.token)).eligible_program_ids;
  const ineligible = fromDatabase<number>(`App\\Models\\Program::whereNotIn('id', [${eligible.join(",")}])->value('id')`);
  const response = await request.put(`http://127.0.0.1:8010/api/v1/student/applications/${id}/preferences`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${student.token}` },
    data: { program_ids: [ineligible] },
  });
  expect(response.status()).toBe(422);
});

/** Every typed or chosen value of the visible step. */
const values = (page: Page) =>
  page.locator("input:visible:not([type=file]), select:visible, textarea:visible").evaluateAll((fields) =>
    fields.map((field) => {
      const input = field as HTMLInputElement;
      return ["checkbox", "radio"].includes(input.type) ? String(input.checked) : input.value;
    }),
  );

test("item 07 every step forward, back to the first, and forward again without losing anything", async ({ page, request }) => {
  const student = await registerStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "91");

  const seen: { title: string; values: string[] }[] = [];
  for (let step = 0; step < 14; step += 1) {
    await page.waitForLoadState("networkidle");
    const title = await stepHeading(page).innerText();
    if (title.includes("الاعتماد النهائي")) break;
    await fillStep(page);
    await page.waitForLoadState("networkidle");
    seen.push({ title, values: await values(page) });
    await goNext(page);
  }
  expect(seen.length).toBe(10);

  for (let index = seen.length - 1; index >= 0; index -= 1) {
    await previous(page).click();
    await expect(stepHeading(page)).toHaveText(seen[index].title);
    await expect.poll(() => values(page), { message: `back on "${seen[index].title}"` }).toEqual(seen[index].values);
  }
  for (const step of seen.slice(1)) {
    await goNext(page);
    await expect(stepHeading(page)).toHaveText(step.title);
    await expect.poll(() => values(page), { message: `forward on "${step.title}"` }).toEqual(step.values);
  }
});

test("item 08 a draft is left, the student signs in again and continues it from My Applications", async ({ page, request, context }) => {
  const student = await registerStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "91");
  await advanceTo(page, "بيانات العنوان");
  const id = applicationOf(student.email)!.id;
  expect(applicationOf(student.email)!.status).toBe("draft");

  await context.clearCookies();
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await login(page, student.email);
  await page.goto("/ar/applications");
  await page.locator(`a[href$="/application?id=${id}"]`).click();
  await page.getByTestId("secondary-stage").locator('button[type="submit"]').click();
  await expect(page.getByTestId("secondary-stage")).toBeHidden();
  while (!(await stepHeading(page).innerText()).includes("ولي الأمر")) await goNext(page);
  await expect(page.locator('input[type="text"]:visible').first()).toHaveValue("سامي حداد");
  await expect(page.locator('input[placeholder*="059"]').first()).toHaveValue("0599000111");
  expect(applicationOf(student.email)!.id).toBe(id);
});

test("item 08 reopening without the id does not create a second draft", async ({ page, request }) => {
  const student = await registerStudent(request);
  await saveRecord(request, student);
  const id = await createDraft(request, student);
  await login(page, student.email);
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "91");
  await advanceTo(page, "بيانات العنوان");
  expect(fromDatabase<number>(`App\\Models\\Application::where('user_id', ${userId(student.email)})->count()`)).toBe(1);
  expect(applicationOf(student.email)!.id).toBe(id);
});
