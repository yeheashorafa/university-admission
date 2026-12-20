import type { Locator, Page } from "@playwright/test";
import { API_URL } from "./env";
import {
  advanceTo, ar, expect, fillSecondaryStage, fixture, login, registerStudent, submittedApplication, test,
} from "./helpers";
import { toast } from "./student-helpers";

const uploadOf = (page: Page) =>
  page.waitForResponse((response) => response.url().endsWith("/student/documents") && response.request().method() === "POST");

/** Chooses the certificate, waits for the server to take it. */
async function chooseCertificate(page: Page, input: Locator) {
  const uploaded = uploadOf(page);
  await input.setInputFiles(fixture("certificate.pdf"));
  expect((await uploaded).status()).toBe(201);
}

// A browser fires no change event for a file that is still in the field. Playwright fires one
// anyway, so what these tests prove is that the field is empty when the student chooses again.
test("the wizard takes the same file twice in a row", async ({ page, request }) => {
  const student = await registerStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "91");
  await advanceTo(page, "المستندات");
  const line = page.locator("tbody tr", { hasText: "شهادة الثانوية العامة" });
  const input = line.locator('input[type="file"]');
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await chooseCertificate(page, input);
    await expect(line).toContainText(ar.application.steps.documents.uploaded);
    await expect(line.getByRole("button", { name: ar.application.steps.documents.replaceFile })).toBeEnabled();
    await expect(input).toHaveValue("");
  }
});

test("the pledged documents card takes the same file again", async ({ page, request }) => {
  const student = await registerStudent(request);
  const id = await submittedApplication(request, student);
  await login(page, student.email);
  await page.goto(`/ar/status/${id}`);
  const card = page.getByTestId("pledged-documents");
  await expect(card.getByRole("listitem")).toHaveCount(2);
  const input = card.locator('input[type="file"]').first();

  // A successful upload removes its line, so the same field is chosen from twice only after a failure.
  await page.route(`${API_URL}/api/v1/student/documents`, (route) => (route.request().method() === "POST" ? route.abort("internetdisconnected") : route.continue()));
  await input.setInputFiles(fixture("certificate.pdf"));
  await expect(toast(page, ar.studentStatusWorkflow.pledgedDocuments.failed)).toBeVisible();
  await expect(input).toBeEnabled();
  await expect(input).toHaveValue("");
  await page.unroute(`${API_URL}/api/v1/student/documents`);

  await chooseCertificate(page, input);
  await expect(card.getByRole("listitem")).toHaveCount(1);
  // The next line takes the very same file.
  await chooseCertificate(page, card.locator('input[type="file"]').first());
  await expect(card).toHaveCount(0);
});
