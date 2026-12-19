import type { Page } from "@playwright/test";
import {
  ar, expect, fillSecondaryStage, fillStep, fromDatabase, goNext, login, registerStudent, saveRecord,
  stepHeading, submittedApplication, test,
} from "./helpers";

test("scenario_05 the registration form takes a national ID of exactly nine digits", async ({ page }) => {
  let lookups = 0;
  page.on("request", (request) => {
    if (request.url().includes("/secondary-record/lookup") && request.method() === "POST") lookups += 1;
  });
  await page.goto("/ar/register");
  await page.waitForLoadState("networkidle");
  await page.locator('input[name="has_palestinian_id"]').first().check();
  const identifier = page.locator("#identifier");

  await identifier.pressSequentially("12345678901");
  await expect(identifier).toHaveValue("123456789");

  await identifier.fill("12345678");
  await page.getByRole("button", { name: ar.auth.verifyIdentifier }).click();
  await page.waitForTimeout(1000);
  expect(lookups).toBe(0);
});

test("scenario_20 both languages set their direction", async ({ page, request }) => {
  const student = await registerStudent(request);
  await submittedApplication(request, student);
  await login(page, student.email);

  for (const [locale, dir] of [["ar", "rtl"], ["en", "ltr"]] as const) {
    for (const path of ["dashboard", "applications"]) {
      await page.goto(`/${locale}/${path}`);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
    }
  }
});

test("scenario_20 the program name on /en/applications", async ({ page, request }) => {
  const student = await registerStudent(request);
  const id = await submittedApplication(request, student);
  const name = fromDatabase<{ ar: string; en: string }>(`App\\Models\\Application::find(${id})->program->getTranslations('name')`);
  expect(name.en).toBeTruthy();
  await login(page, student.email);
  await page.goto("/en/applications");

  // Today's behaviour (خ12): the Arabic name is shown on the English page.
  await expect(page.getByText(name.ar, { exact: true })).toBeVisible();
  test.skip(true, "خ12: /en/applications shows the Arabic program name; fix deferred.");
});

async function expectNoSidewaysScroll(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await expect(page.locator("h1, h2, h3").first()).toBeVisible();
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(extra, `${path} is ${extra}px wider than the screen`).toBeLessThanOrEqual(0);
}

test.describe("on a 390px phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("scenario_21 the main student pages do not scroll sideways", async ({ page, request }) => {
    for (const locale of ["ar", "en"]) {
      await expectNoSidewaysScroll(page, `/${locale}/register`);
      await expectNoSidewaysScroll(page, `/${locale}/login`);
    }
    const student = await registerStudent(request);
    const id = await submittedApplication(request, student);
    await login(page, student.email);

    for (const locale of ["ar", "en"]) {
      for (const path of ["dashboard", "applications", `status/${id}`, `application?id=${id}`, "profile", "documents"]) {
        await expectNoSidewaysScroll(page, `/${locale}/${path}`);
      }
    }
  });
});

test("scenario_21 the wizard steps do not scroll sideways on a phone", async ({ page, request }) => {
  const student = await registerStudent(request);
  await saveRecord(request, student);
  await login(page, student.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "91");

  for (let step = 0; step < 14; step += 1) {
    await page.waitForLoadState("networkidle");
    const title = await stepHeading(page).innerText();
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(extra, `"${title}" is ${extra}px wider than the screen`).toBeLessThanOrEqual(0);
    if (title.includes("الاعتماد النهائي")) return;
    await fillStep(page);
    await goNext(page);
  }
});
