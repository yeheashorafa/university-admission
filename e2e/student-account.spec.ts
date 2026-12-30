import { API_URL } from "./env";
import { api, ar, expect, fromDatabase, login, registerStudent, test } from "./helpers";
import { LIMITED_API, startPersistentCacheBackend, toast, userId } from "./student-helpers";

const PROTECTED = ["dashboard", "applications", "documents", "profile", "notifications", "application"];

test("item 03 a wrong password is explained, sign in and out work, and protected pages then redirect", async ({ page, request }) => {
  const student = await registerStudent(request);
  await page.goto("/ar/login");
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(student.email);
  await page.locator("#password").fill("wrong-password-1");
  await page.locator('button[type="submit"]').click();
  await expect(toast(page, /\S/)).toBeVisible();
  await expect(page).toHaveURL(/\/login/);

  await login(page, student.email);
  await page.waitForLoadState("networkidle");
  // The account menu of the navbar.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("header button").last().click();
  // The account saved the English of its API registration, so signing in opened the English pages.
  await page.getByRole("button", { name: "Logout" }).last().click();
  await page.waitForURL(/\/login/);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(student.email);

  for (const path of PROTECTED) {
    await page.goto(`/ar/${path}`);
    await expect(page, `${path} stays open after signing out`).toHaveURL(/\/login/);
  }
});

test("item 03 the token is dead on the server after signing out", async ({ request }) => {
  const stop = await startPersistentCacheBackend();
  try {
    const student = await registerStudent(request);
    const headers = { Accept: "application/json", Authorization: `Bearer ${student.token}` };
    expect((await request.get(`${LIMITED_API}/api/v1/auth/me`, { headers })).status()).toBe(200);
    expect((await request.post(`${LIMITED_API}/api/v1/auth/logout`, { headers })).ok()).toBeTruthy();
    expect((await request.get(`${LIMITED_API}/api/v1/auth/me`, { headers })).status()).toBe(401);
  } finally {
    stop();
  }
});

test("item 04 phone, address and emergency contact are saved and survive a reload; locked fields cannot be typed in", async ({ page, request }) => {
  const student = await registerStudent(request);
  await login(page, student.email);
  await page.goto("/ar/profile");
  await page.waitForLoadState("networkidle");

  await expect(page.locator("#email-address")).toBeDisabled();
  await expect(page.locator("#email-address")).toHaveValue(student.email);
  await expect(page.getByText(student.nationalId).first()).toBeVisible();
  const editable = await page.locator("input:not([disabled]):not([readonly])").evaluateAll((inputs) => inputs.map((i) => (i as HTMLInputElement).value));
  expect(editable).not.toContain(student.nationalId);
  expect(editable).not.toContain(student.email);

  const phone = `056${Date.now().toString().slice(-7)}`;
  await page.locator("#phone-number").fill(phone);
  await page.locator("#governorate").selectOption({ index: 1 });
  const governorate = await page.locator("#governorate").inputValue();
  await page.locator("#address-line").fill("شارع الوحدة 5");
  await page.locator("#emergency-name").fill("خالد حداد");
  await page.locator("#emergency-relationship").fill("أب");
  await page.locator("#emergency-phone").fill("0599123456");
  await page.getByRole("button", { name: ar.profile.saveContactInfo }).click();
  await expect(toast(page, ar.profile.contactSaveSuccess)).toBeVisible();

  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(page.locator("#phone-number")).toHaveValue(phone);
  await expect(page.locator("#governorate")).toHaveValue(governorate);
  await expect(page.locator("#address-line")).toHaveValue("شارع الوحدة 5");
  await expect(page.locator("#emergency-name")).toHaveValue("خالد حداد");
  await expect(page.locator("#emergency-phone")).toHaveValue("0599123456");
});

test("item 04 personal information is saved and survives a reload", async ({ page, request }) => {
  const student = await registerStudent(request);
  await login(page, student.email);
  await page.goto("/ar/profile");
  await page.waitForLoadState("networkidle");
  await page.locator("#gender").selectOption("female");
  await page.locator("#nationality").fill("فلسطينية");
  await page.locator("#date-of-birth").fill("2006-03-04");
  await page.locator("#place-of-birth").fill("غزة");
  await page.getByRole("button", { name: ar.profile.savePersonalInfo }).click();
  await expect(page.locator("[data-sonner-toast][data-type=success]").first()).toBeVisible();
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(page.locator("#nationality")).toHaveValue("فلسطينية");
  await expect(page.locator("#date-of-birth")).toHaveValue("2006-03-04");
});

test("item 04 an invalid phone is refused with a message and nothing changes", async ({ page, request }) => {
  const student = await registerStudent(request);
  const before = fromDatabase<string>(`App\\Models\\User::find(${userId(student.email)})->phone`);
  await login(page, student.email);
  await page.goto("/ar/profile");
  await page.waitForLoadState("networkidle");
  await page.locator("#phone-number").fill("abc");
  await page.getByRole("button", { name: ar.profile.saveContactInfo }).click();
  await expect(page.locator("[data-sonner-toast][data-type=error]").first()).toBeVisible();
  expect(fromDatabase<string>(`App\\Models\\User::find(${userId(student.email)})->phone`)).toBe(before);
});

test("item 04 the server ignores or refuses a change of email and national ID", async ({ request }) => {
  const student = await registerStudent(request);
  await request.put(`${API_URL}/api/v1/student/profile`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${student.token}` },
    data: { email: "other@e2e.test", phone: `056${Date.now().toString().slice(-7)}`, personal_information: { national_id: "123123123" } },
  });
  const me = await api<{ email: string }>(request, "get", "/auth/me", student.token);
  expect(me.email).toBe(student.email);
  const nationalId = fromDatabase<string>(`App\\Models\\User::find(${userId(student.email)})->personalInformation->national_id`);
  expect(nationalId, "a student changed the national ID they registered with").toBe(student.nationalId);
});
