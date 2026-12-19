import {
  advanceTo, ar, confirmAndSubmit, confirmationPath, expect, fillSecondaryStage, fixture, fromDatabase, login, registerStudent,
  submittedApplication, test,
} from "./helpers";

test("decision 2 registering a used identity ends on the same page as a new one", async ({ page, request }) => {
  const taken = await registerStudent(request);
  const fresh = `8${String(Date.now()).slice(-8)}`;
  const texts: string[] = [];
  const emails: string[] = [];

  for (const [index, identifier] of [fresh, taken.nationalId].entries()) {
    const email = `page${Date.now()}${index}@e2e.test`;
    emails.push(email);
    await page.goto("/ar/register");
    await page.waitForLoadState("networkidle");
    await page.locator('input[name="has_palestinian_id"]').first().check();
    await page.locator('input[name="current_residence"]').first().check();
    await page.locator("#identifier").fill(identifier);
    await page.getByRole("button", { name: ar.auth.verifyIdentifier }).click();
    await page.locator("#full-name-ar").fill("ريم خالد سامي حداد");
    await page.locator("#email").fill(email);
    await page.locator("#phone").fill(`056${String(Date.now()).slice(-7)}`);
    await page.locator("#password").fill("password123");
    await page.locator("#password-confirmation").fill("password123");
    await page.locator('button[type="submit"]').click();

    const received = page.getByTestId("registration-received");
    await expect(received).toContainText(ar.auth.registrationReceived);
    texts.push(await received.innerText());
    expect(await page.evaluate(() => localStorage.getItem("user"))).toBeNull();
  }

  expect(texts[1]).toBe(texts[0]);

  // The account of the new identity appears only when the emailed link is opened.
  const accounts = () => fromDatabase<number>(`App\\Models\\User::where('email', '${emails[0]}')->count()`);
  expect(accounts()).toBe(0);
  await page.goto(confirmationPath(emails[0]));
  await expect(page.getByRole("heading", { name: ar.auth.emailVerified })).toBeVisible();
  expect(accounts()).toBe(1);
  await login(page, emails[0], "password123");
});

test("decision 1 an application is submitted on pledges and the files are uploaded afterwards", async ({ page, request }) => {
  const student = await registerStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "91");
  await advanceTo(page, "الاعتماد النهائي");
  await confirmAndSubmit(page);

  const id = fromDatabase<number>("App\\Models\\Application::latest('id')->value('id')");
  await page.goto(`/ar/status/${id}`);
  const card = page.getByTestId("pledged-documents");
  await expect(card.getByRole("listitem")).toHaveCount(2);
  await card.locator('input[type="file"]').first().setInputFiles(fixture("certificate.pdf"));
  await expect(card.getByRole("listitem")).toHaveCount(1);
});

test("decision 1 a submitted application built on pledges is listed with what is still owed", async ({ page, request }) => {
  const student = await registerStudent(request);
  const id = await submittedApplication(request, student);
  await login(page, student.email);
  await page.goto(`/en/status/${id}`);
  await expect(page.getByTestId("pledged-documents").getByRole("listitem")).toHaveCount(2);
});
