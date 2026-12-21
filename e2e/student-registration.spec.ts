import { api, ar, confirmationPath, expect, fromDatabase, login, test } from "./helpers";
import { unique } from "./student-helpers";

const accounts = (email: string) => fromDatabase<number>(`App\\Models\\User::where('email', '${email}')->count()`);
const waiting = (email: string) => fromDatabase<number>(`App\\Models\\PendingRegistration::where('email', '${email}')->count()`);

for (const palestinian of [true, false]) {
  test(`item 01 full registration in the browser with a ${palestinian ? "national ID" : "passport"}, confirmation from the queue, then sign in`, async ({ page }) => {
    const id = unique();
    const email = `ui${id}@e2e.test`;
    await page.goto("/ar/register");
    await page.waitForLoadState("networkidle");
    await page.locator('input[name="has_palestinian_id"]').nth(palestinian ? 0 : 1).check();
    await page.locator('input[name="current_residence"]').nth(palestinian ? 0 : 1).check();
    await page.locator("#identifier").fill(palestinian ? `6${id}` : `PP${id}`);
    await page.getByRole("button", { name: ar.auth.verifyIdentifier }).click();
    await page.locator("#full-name-ar").fill("ريم خالد سامي حداد");
    await page.locator("#email").fill(email);
    await page.locator("#phone").fill(`056${id.slice(-7)}`);
    await page.locator('button[type="submit"]').click();
    await expect(page.getByTestId("registration-received")).toContainText(ar.auth.registrationReceived);
    expect(accounts(email)).toBe(0);
    expect(waiting(email)).toBe(1);

    await page.goto(confirmationPath(email));
    await page.waitForLoadState("networkidle");
    // A short password and a mismatch are refused on the page.
    await page.locator("#confirm-password").fill("short");
    await page.locator("#confirm-password-confirmation").fill("short");
    await page.getByRole("button", { name: ar.auth.finishRegistration }).click();
    await expect(page.getByRole("alert").filter({ hasText: ar.auth.passwordMin })).toBeVisible();
    await page.locator("#confirm-password").fill("password-abc-1");
    await page.locator("#confirm-password-confirmation").fill("password-abc-2");
    await page.getByRole("button", { name: ar.auth.finishRegistration }).click();
    await expect(page.getByRole("alert").filter({ hasText: ar.auth.passwordsDoNotMatch })).toBeVisible();
    await page.locator("#confirm-password-confirmation").fill("password-abc-1");
    await page.getByRole("button", { name: ar.auth.finishRegistration }).click();
    await expect(page.getByRole("heading", { name: ar.auth.emailVerified })).toBeVisible();
    expect(accounts(email)).toBe(1);
    await login(page, email, "password-abc-1");
  });
}

async function requestRegistration(request: Parameters<typeof api>[0]) {
  const id = unique();
  const email = `link${id}@e2e.test`;
  await api(request, "post", "/auth/register", null, {
    data: { has_palestinian_id: true, current_residence: "inside_gaza", national_id: `5${id}`, email, phone: `057${id.slice(-7)}`, name: "ريم خالد سامي حداد" },
  });
  return email;
}

async function choosePassword(page: import("@playwright/test").Page, link: string) {
  await page.goto(link);
  await page.waitForLoadState("networkidle");
  await page.locator("#confirm-password").fill("password-abc-1");
  await page.locator("#confirm-password-confirmation").fill("password-abc-1");
  await page.getByRole("button", { name: ar.auth.finishRegistration }).click();
}

test("item 02 an expired link is refused and creates no account", async ({ page, request }) => {
  const email = await requestRegistration(request);
  const link = confirmationPath(email);
  fromDatabase(`App\\Models\\PendingRegistration::where('email', '${email}')->update(['expires_at' => now()->subMinute()])`);
  await choosePassword(page, link);
  await expect(page.getByRole("heading", { name: ar.auth.emailVerifyFailed })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: /[؀-ۿ]/ })).toBeVisible();
  expect(accounts(email)).toBe(0);
});

test("item 02 a link already used is refused", async ({ page, request }) => {
  const email = await requestRegistration(request);
  const link = confirmationPath(email);
  await choosePassword(page, link);
  await expect(page.getByRole("heading", { name: ar.auth.emailVerified })).toBeVisible();
  await choosePassword(page, link);
  await expect(page.getByRole("heading", { name: ar.auth.emailVerifyFailed })).toBeVisible();
  expect(accounts(email)).toBe(1);
});

test("item 02 'this is not me' deletes the waiting request and kills the link", async ({ page, request }) => {
  const email = await requestRegistration(request);
  const link = confirmationPath(email);
  await page.goto(`${link}&action=cancel`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: ar.auth.notMyRequest }).click();
  await expect(page.getByRole("heading", { name: ar.auth.requestCancelled })).toBeVisible();
  expect(waiting(email)).toBe(0);
  await choosePassword(page, link);
  await expect(page.getByRole("heading", { name: ar.auth.emailVerifyFailed })).toBeVisible();
  expect(accounts(email)).toBe(0);
});

test("item 02 the link shows the imported record read-only, or the typed name when there is none", async ({ page, request }) => {
  const id = unique();
  const nationalId = `7${id}`;
  const email = `record${id}@e2e.test`;
  fromDatabase(
    `App\\Models\\PendingSecondarySchoolRecord::factory()->create(['national_id' => '${nationalId}', 'passport_number' => null, 'average' => 92.5, 'first_name_ar' => 'ليان', 'father_name_ar' => 'محمود', 'grandfather_name_ar' => 'علي', 'family_name_ar' => 'النجار'])->id`,
  );
  await api(request, "post", "/auth/register", null, {
    data: { has_palestinian_id: true, current_residence: "inside_gaza", national_id: nationalId, email, phone: `057${id.slice(-7)}` },
  });
  await page.goto(confirmationPath(email));
  const details = page.getByTestId("registration-details");
  for (const shown of ["ليان محمود علي النجار", nationalId, "92.5%", ar.auth.verifiedNameSource]) await expect(details).toContainText(shown);
  await expect(details.locator("input, textarea, select, button, [contenteditable]")).toHaveCount(0);
  await expect(page.locator("input")).toHaveCount(2);

  await page.goto(confirmationPath(await requestRegistration(request)));
  await expect(details).toContainText("ريم خالد سامي حداد");
  await expect(details).not.toContainText(ar.auth.verifiedNameSource);
});
