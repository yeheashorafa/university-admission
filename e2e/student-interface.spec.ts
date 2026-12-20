import type { Page } from "@playwright/test";
import { API_URL } from "./env";
import {
  advanceTo, ar, expect, fillSecondaryStage, fillStep, fixture, fromDatabase, login, registerStudent, saveRecord, stepHeading, submittedApplication, test,
} from "./helpers";
import { pdf, rawUpload, toast, typeId } from "./student-helpers";

/** Visible Arabic text of the page, without the pieces the student typed. */
async function arabicText(page: Page) {
  const body = await page.locator("body").innerText();
  return body.split("\n").filter((line) => /[؀-ۿ]/.test(line) && !/ريم|سامي|حداد/.test(line))
    // The logo names the university in both languages on purpose.
    .filter((line) => line.trim() !== "الجامعة الإسلامية بغزة");
}

test("item 20 the language button switches direction and texts on every student page", async ({ page, request }) => {
  const student = await registerStudent(request);
  const id = await submittedApplication(request, student);
  await login(page, student.email);
  const problems: Record<string, string[]> = {};
  for (const path of ["dashboard", "applications", `status/${id}`, "documents", "profile", "notifications"]) {
    await page.goto(`/ar/${path}`);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.getByRole("link", { name: "Change language" }).first().click();
    await page.waitForURL(new RegExp(`/en/${path}`));
    await page.waitForLoadState("networkidle");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    const left = await arabicText(page);
    if (left.length) problems[path] = [...new Set(left)];
  }
  expect(problems, "Arabic text left on English pages").toEqual({});
});

test("item 20 program names in the English wizard are English", async ({ page, request }) => {
  const student = await registerStudent(request);
  await saveRecord(request, student);
  await login(page, student.email);
  await page.goto("/en/application");
  await page.waitForLoadState("networkidle");
  const names = fromDatabase<string[]>("App\\Models\\Program::get()->map(fn ($p) => $p->getTranslation('name', 'ar', false))");
  const english = fromDatabase<string[]>("App\\Models\\Program::get()->map(fn ($p) => $p->getTranslation('name', 'en', false))");
  const stage = page.getByTestId("secondary-stage");
  await stage.locator('button[type="submit"]').click();
  await expect(stage).toBeHidden();
  const next = page.getByRole("button", { name: "Next", exact: true });
  for (let step = 0; step < 6; step += 1) {
    await page.waitForLoadState("networkidle");
    const title = await stepHeading(page).innerText();
    if (/preference/i.test(title)) break;
    for (const field of await page.locator("input:visible, select:visible").all()) {
      if ((await field.isDisabled()) || (await field.getAttribute("readonly")) !== null || (await field.inputValue())) continue;
      const tag = await field.evaluate((e) => e.tagName);
      const type = await field.getAttribute("type");
      if (tag === "SELECT") await field.selectOption({ index: 1 });
      else if (type === "date") await field.fill("2007-05-01");
      else if (type === "tel" || /059/.test((await field.getAttribute("placeholder")) ?? "")) await field.fill("0599000111");
      else if (/911|id/i.test(`${await field.getAttribute("placeholder")}${await field.getAttribute("name")}`)) await field.fill("911111111");
      else await field.fill("Sami");
    }
    await next.click();
    await expect(stepHeading(page)).not.toHaveText(title);
  }
  await expect(stepHeading(page)).toContainText(/preference/i);
  await page.getByRole("button", { name: /Faculty of Arts/ }).click();
  await expect(page.getByRole("button", { name: /add to preference/i }).first()).toBeVisible();
  const shown = await page.locator("h4").allInnerTexts();
  expect(shown.filter((name) => names.includes(name))).toEqual([]);
  expect(shown.some((name) => english.includes(name))).toBeTruthy();
});

async function sidewaysScroll(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

test.describe("on a 390px phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("item 21 pages with content do not scroll sideways, in both languages", async ({ page, request }) => {
    const student = await registerStudent(request);
    const id = await submittedApplication(request, student);
    await rawUpload(request, student.token, typeId("other"), { name: `${"very-long-file-name-".repeat(6)}.pdf`, mimeType: "application/pdf", buffer: pdf() });
    await login(page, student.email);
    const wide: string[] = [];
    for (const locale of ["ar", "en"]) {
      for (const path of ["dashboard", "applications", `status/${id}`, "documents", "profile", "notifications", "faculties", "verify-email?token=" + "a".repeat(64), "forgot-password"]) {
        await page.goto(`/${locale}/${path}`);
        await page.waitForLoadState("networkidle");
        const extra = await sidewaysScroll(page);
        if (extra > 0) wide.push(`/${locale}/${path.split("?")[0]}: ${extra}px`);
      }
    }
    expect(wide).toEqual([]);
  });

  test("item 21 the documents table works on a phone: a file is uploaded and replaced", async ({ page, request }) => {
    const student = await registerStudent(request);
    await login(page, student.email);
    await page.goto("/ar/application");
    await fillSecondaryStage(page, "91");
    await advanceTo(page, "المستندات");
    const line = page.locator("tbody tr", { hasText: "شهادة الثانوية العامة" });
    await line.locator('input[type="file"]').setInputFiles(fixture("certificate.pdf"));
    await expect(line).toContainText(ar.application.steps.documents.uploaded);
    await line.locator('input[type="file"]').setInputFiles(fixture("photo.png"));
    await expect(line).toContainText("photo.png");
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
  });
});

const FAILURES = [
  { label: "a lost connection", handle: (route: import("@playwright/test").Route) => route.abort("internetdisconnected") },
  { label: "a 500 answer", handle: (route: import("@playwright/test").Route) => route.fulfill({ status: 500, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ message: "Server Error" }) }) },
];

for (const { label, handle } of FAILURES) {
  test(`item 22 ${label} on sign in is explained and the form still works`, async ({ page, request }) => {
    const student = await registerStudent(request);
    await page.goto("/ar/login");
    await page.waitForLoadState("networkidle");
    await page.route(`${API_URL}/api/v1/auth/login`, handle);
    await page.locator("#email").fill(student.email);
    await page.locator("#password").fill("e2e-Student-pass-1");
    await page.locator('button[type="submit"]').click();
    await expect(toast(page, label.startsWith("a lost") ? ar.auth.loginErrors.network : ar.auth.loginErrors.server)).toBeVisible();
    await page.unroute(`${API_URL}/api/v1/auth/login`);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL(/\/dashboard/);
  });

  test(`item 22 ${label} while loading student pages shows a message with retry, not a blank page`, async ({ page, request }) => {
    const student = await registerStudent(request);
    const id = await submittedApplication(request, student);
    await login(page, student.email);
    const silent: string[] = [];
    for (const path of ["dashboard", "applications", `status/${id}`, "documents", "profile", "notifications"]) {
      await page.route(`${API_URL}/api/v1/student/**`, handle);
      await page.goto(`/ar/${path}`);
      const retry = page.getByRole("button", { name: /إعادة المحاولة|حاول/ }).first();
      const shown = await retry.waitFor({ timeout: 20_000 }).then(() => true).catch(() => false);
      await page.unroute(`${API_URL}/api/v1/student/**`);
      if (!shown) silent.push(path);
      await expect(page.locator("body"), path).not.toContainText("Server Error");
    }
    expect(silent, "no error message with a retry button").toEqual([]);
  });

  test(`item 22 ${label} while saving a wizard step keeps the data and lets the student retry`, async ({ page, request }) => {
    const student = await registerStudent(request);
    await login(page, student.email);
    await page.goto("/ar/application");
    await fillSecondaryStage(page, "91");
    await advanceTo(page, "ولي الأمر");
    await fillStep(page);
    await page.route(`${API_URL}/api/v1/student/social-information`, handle);
    await page.getByRole("button", { name: "التالي", exact: true }).click();
    await expect(page.locator("[data-sonner-toast][data-type=error]").first()).toBeVisible();
    await expect(stepHeading(page)).toContainText("ولي الأمر");
    await expect(page.locator('input[placeholder*="059"]').first()).toHaveValue("0599000111");
    await page.unroute(`${API_URL}/api/v1/student/social-information`);
    await page.getByRole("button", { name: "التالي", exact: true }).click();
    await expect(stepHeading(page)).not.toContainText("ولي الأمر");
  });

  test(`item 22 ${label} during an upload is explained and the upload can be repeated`, async ({ page, request }) => {
    const student = await registerStudent(request);
    await login(page, student.email);
    await page.goto("/ar/application");
    await fillSecondaryStage(page, "91");
    await advanceTo(page, "المستندات");
    await page.route(`${API_URL}/api/v1/student/documents`, (route) => (route.request().method() === "POST" ? handle(route) : route.continue()));
    const line = page.locator("tbody tr", { hasText: "شهادة الثانوية العامة" });
    await line.locator('input[type="file"]').setInputFiles(fixture("certificate.pdf"));
    await expect(toast(page, ar.application.steps.documents.uploadError)).toBeVisible();
    await expect(line).not.toContainText(ar.application.steps.documents.uploaded);
    await page.unroute(`${API_URL}/api/v1/student/documents`);
    // The same file again: the input must fire a second time.
    await line.locator('input[type="file"]').setInputFiles([]);
    await line.locator('input[type="file"]').setInputFiles(fixture("certificate.pdf"));
    await expect(line).toContainText(ar.application.steps.documents.uploaded);
  });
}

const SERVER_MESSAGES = { ar: "حدث خطأ في الخادم. يرجى المحاولة لاحقاً.", en: "Something went wrong on the server. Please try again later." };

for (const locale of ["ar", "en"] as const) {
  test(`item 22 a 500 answer is worded by the page in /${locale}, never with the server text`, async ({ page, request }) => {
    const student = await registerStudent(request);
    const id = await submittedApplication(request, student);
    await login(page, student.email);
    const fail = (route: import("@playwright/test").Route) => route.fulfill({ status: 500, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: '{"message":"Server Error"}' });
    for (const scope of ["student", "public"]) await page.route(`${API_URL}/api/v1/${scope}/**`, fail);

    for (const path of ["applications", "documents", "dashboard", `status/${id}`, "profile", "notifications", "application", "faculties"]) {
      await page.goto(`/${locale}/${path}`);
      await page.waitForLoadState("networkidle");
      if (path === "applications" || path === "documents") {
        await expect(page.getByText(SERVER_MESSAGES[locale]).first(), path).toBeVisible();
        await expect(page.getByRole("button", { name: locale === "ar" ? /إعادة المحاولة/ : /retry|try again/i }).first(), path).toBeVisible();
      }
      await page.waitForTimeout(1000);
      await expect(page.locator("body"), path).not.toContainText("Server Error");
    }
  });
}
