import type { APIRequestContext, Page } from "@playwright/test";
import { API_URL } from "./env";
import { advanceTo, ar, expect, login, test } from "./helpers";
import { registerImportedStudent } from "./student-helpers";

const text = ar.studentAiConsent;
const prompt = (page: Page) => page.getByTestId("ai-consent-prompt");
const agree = (page: Page) => prompt(page).getByRole("button", { name: text.agree, exact: true });

async function consentOf(request: APIRequestContext, token: string) {
  const response = await request.get(`${API_URL}/api/v1/student/ai-consent`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` } });
  return (await response.json()) as { granted: boolean; consent_version: string | null; required_version: string };
}

/** Opens a student page and waits until it knows the consent, so that a missing prompt means something. */
async function visit(page: Page, path: string) {
  const answered = page.waitForResponse((r) => r.url().endsWith("/api/v1/student/ai-consent") && r.request().method() === "GET");
  await page.goto(path);
  await answered;
  await page.waitForLoadState("networkidle");
}

/** The documents step of the application page, where the consent card lives. */
async function openDocumentsStep(page: Page) {
  await page.goto("/ar/application");
  await page.getByTestId("secondary-stage").locator("button").last().click();
  await expect(page.getByTestId("secondary-stage")).toBeHidden();
  await advanceTo(page, "المستندات");
}

test("accepting sends the current version and the prompt gives way to the granted state", async ({ page, request }) => {
  const student = await registerImportedStudent(request);
  await login(page, student.email);
  await visit(page, "/ar/dashboard");
  const { required_version } = await consentOf(request, student.token);

  const sent = page.waitForRequest((r) => r.url().endsWith("/api/v1/student/ai-consent") && r.method() === "POST");
  await agree(page).click();
  expect((await sent).postDataJSON()).toEqual({ consent_version: required_version });

  await expect(prompt(page)).toHaveCount(0);
  expect(await consentOf(request, student.token)).toMatchObject({ granted: true, consent_version: required_version });
  await openDocumentsStep(page);
  await expect(page.getByRole("button", { name: text.withdraw, exact: true })).toBeVisible();
  await expect(page.getByText(text.text)).toHaveCount(0);
});

test("a refused version shows the error from the messages and keeps the prompt", async ({ page, request }) => {
  const student = await registerImportedStudent(request);
  await login(page, student.email);
  await page.waitForLoadState("networkidle");
  // The page is told an old version, so the real server refuses what it sends back.
  await page.route("**/api/v1/student/ai-consent", async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), required_version: "0" } });
  });
  await visit(page, "/ar/dashboard");

  const answered = page.waitForResponse((r) => r.url().endsWith("/api/v1/student/ai-consent") && r.request().method() === "POST");
  await agree(page).click();
  expect((await answered).status()).toBe(422);

  await expect(prompt(page).getByRole("alert")).toHaveText(text.saveError);
  await expect(agree(page)).toBeEnabled();
  expect((await consentOf(request, student.token)).granted).toBe(false);
});

async function withdraw(request: APIRequestContext, token: string) {
  const headers = { Accept: "application/json", Authorization: `Bearer ${token}` };
  const { required_version } = await consentOf(request, token);
  const url = `${API_URL}/api/v1/student/ai-consent`;
  expect((await request.post(url, { headers, data: { consent_version: required_version } })).ok()).toBeTruthy();
  expect((await request.delete(url, { headers })).ok()).toBeTruthy();
}

test("a student who withdrew is asked once, then only on the application page", async ({ page, request }) => {
  const student = await registerImportedStudent(request);
  await login(page, student.email);
  await page.waitForLoadState("networkidle");
  await withdraw(request, student.token);

  await visit(page, "/ar/dashboard");
  await expect(prompt(page)).toBeVisible();

  await visit(page, "/ar/dashboard");
  await expect(prompt(page)).toHaveCount(0);
  await visit(page, "/ar/applications");
  await expect(prompt(page)).toHaveCount(0);

  await openDocumentsStep(page);
  await expect(page.getByText(text.text)).toBeVisible();

  // Withdrawing again is a new withdrawal, also when the page never saw the consent in between.
  await withdraw(request, student.token);
  await visit(page, "/ar/applications");
  await expect(prompt(page)).toBeVisible();
});

test("later hides the prompt on every page until the next sign-in", async ({ page, request }) => {
  const student = await registerImportedStudent(request);
  await login(page, student.email);
  await visit(page, "/ar/dashboard");
  await prompt(page).getByRole("button", { name: text.later, exact: true }).click();
  await expect(prompt(page)).toHaveCount(0);

  // Full page loads, not only in-app navigation.
  for (const path of ["/ar/dashboard", "/ar/applications", "/ar/profile"]) {
    await visit(page, path);
    await expect(prompt(page), path).toHaveCount(0);
  }

  // The account menu of the navbar.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("header button").last().click();
  await page.getByRole("button", { name: "تسجيل الخروج" }).last().click();
  await page.waitForURL(/\/login/);

  await login(page, student.email);
  await visit(page, "/ar/dashboard");
  await expect(prompt(page)).toBeVisible();
});
