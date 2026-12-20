import type { Page } from "@playwright/test";
import { API_URL } from "./env";
import {
  advanceTo, ar, expect, fillSecondaryStage, fixture, goNext, login, nextButton, registerStudent, saveRecord, stepHeading, test,
} from "./helpers";
import {
  applicationOf, attachedTo, createDraft, documentsOf, LIMITED_API, pdf, png, rawUpload, registerImportedStudent, registerPassportStudent,
  startPersistentCacheBackend, toast, typeId,
} from "./student-helpers";

const step = ar.application.steps.documents;
const row = (page: Page, name: string) => page.locator("tbody tr", { hasText: name });
const ID_FRONT = "الهوية الشخصية (الوجه الأمامي)";
const ID_BACK = "الهوية الشخصية (الوجه الخلفي)";
const CERTIFICATE = "شهادة الثانوية العامة";
const PASSPORT = "جواز السفر";

async function toDocumentsStep(page: Page, email: string) {
  await login(page, email);
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "91");
  await advanceTo(page, "المستندات");
}

async function upload(page: Page, name: string, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  await row(page, name).locator('input[type="file"]').setInputFiles(typeof file === "string" ? fixture(file) : file);
  await expect(row(page, name)).toContainText(step.uploaded);
}

test("item 09 both faces of the ID card, the certificate and the photo are uploaded and attached", async ({ page, request }) => {
  const student = await registerStudent(request);
  await toDocumentsStep(page, student.email);
  await expect(row(page, PASSPORT)).toHaveCount(0);
  await upload(page, ID_FRONT, "photo.png");
  await upload(page, ID_BACK, "certificate.pdf");
  await upload(page, CERTIFICATE, "certificate.pdf");
  const id = applicationOf(student.email)!.id;
  expect(attachedTo(id).map((d) => d.type).sort()).toEqual(["high_school_certificate", "national_id_back", "national_id_front", "personal_photo"]);
  await goNext(page);
});

test("item 09 a student without an ID uploads the passport instead", async ({ page, request }) => {
  const student = await registerPassportStudent(request);
  await toDocumentsStep(page, student.email);
  await expect(row(page, ID_FRONT)).toHaveCount(0);
  await expect(row(page, ID_BACK)).toHaveCount(0);
  await expect(row(page, PASSPORT)).toContainText(ar.documents.required);
  await upload(page, PASSPORT, "photo.png");
  await upload(page, CERTIFICATE, "certificate.pdf");
  expect(attachedTo(applicationOf(student.email)!.id).map((d) => d.type)).toContain("passport");
  await goNext(page);
});

const BAD_FILES = [
  { label: "exe", file: { name: "virus.exe", mimeType: "application/x-msdownload", buffer: Buffer.from("MZ\x90\x00 program") } },
  { label: "txt", file: { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("plain text") } },
  { label: "text renamed to pdf", file: { name: "fake.pdf", mimeType: "application/pdf", buffer: Buffer.from("plain text") } },
  { label: "empty", file: { name: "empty.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(0) } },
];

test("item 10 the server refuses wrong types, empty files and files over 50 MB", async ({ request }) => {
  const student = await registerStudent(request);
  for (const { label, file } of BAD_FILES) {
    const response = await rawUpload(request, student.token, typeId("other"), file);
    expect(response.status(), label).toBe(422);
  }
  const huge = await rawUpload(request, student.token, typeId("other"), { name: "huge.png", mimeType: "image/png", buffer: Buffer.concat([png(), Buffer.alloc(51 * 1024 * 1024)]) });
  expect(huge.status()).toBe(422);
  expect(documentsOf(student.email)).toEqual([]);
});

for (const { label, file } of BAD_FILES) {
  test(`item 10 the wizard refuses a ${label} file with a message`, async ({ page, request }) => {
    const student = await registerStudent(request);
    await saveRecord(request, student);
    await toDocumentsStep(page, student.email);
    await page.waitForLoadState("networkidle");
    await row(page, ID_FRONT).locator('input[type="file"]').setInputFiles(file);
    await expect(toast(page, step.uploadError)).toBeVisible();
    await expect(row(page, ID_FRONT)).not.toContainText(step.uploaded);
    expect(documentsOf(student.email).map((d) => d.type)).not.toContain("national_id_front");
  });
}

/** A valid PNG padded to the wanted size. */
const sizedPng = (megabytes: number) => {
  const buffer = Buffer.alloc(megabytes * 1024 * 1024);
  png().copy(buffer);
  return { name: `${megabytes}mb.png`, mimeType: "image/png", buffer };
};

async function uploadOptional(page: Page, file: { name: string; mimeType: string; buffer: Buffer }) {
  const form = page.locator("form", { has: page.locator('input[type="file"]') });
  await form.locator("select").selectOption({ value: String(typeId("other")) });
  await form.locator('input[type="file"]').setInputFiles(file);
  await form.locator('button[type="submit"]').click();
}

async function openDocuments(page: Page, email: string, locale = "ar") {
  await login(page, email);
  await page.goto(`/${locale}/documents`);
  await page.waitForLoadState("networkidle");
}

test("item 10 a 14 MB file is accepted and a 16 MB file is refused", async ({ page, request }) => {
  const student = await registerStudent(request);
  await openDocuments(page, student.email);
  await uploadOptional(page, sizedPng(14));
  await expect(page.locator(".swal2-icon-success")).toBeVisible();
  await page.locator(".swal2-confirm").click();
  await uploadOptional(page, sizedPng(16));
  await expect(page.locator(".swal2-icon-error")).toBeVisible();
  expect(documentsOf(student.email)).toHaveLength(1);
});

test("item 10 the documents page and the photo step both say 15 MB", async ({ page, request }) => {
  const student = await registerStudent(request);
  await saveRecord(request, student);
  await openDocuments(page, student.email);
  await expect(page.getByText(ar.documents.supportedFormats).first()).toBeVisible();
  expect(ar.documents.supportedFormats).toContain("15MB");
  await page.goto("/ar/application");
  await fillSecondaryStage(page, "91");
  await advanceTo(page, "الصورة");
  await expect(page.getByText(ar.application.steps.photo.guidelines.fileSize)).toBeVisible();
  expect(ar.application.steps.photo.guidelines.fileSize).toContain("15");
});

const UPLOAD_MESSAGES = {
  ar: { tooLarge: "حجم الملف أكبر من الحد المسموح (15 ميجابايت).", invalid: "لم يُقبل الملف. تأكد من أنه ملف PDF أو JPG أو PNG سليم." },
  en: { tooLarge: "The file is larger than the 15MB limit.", invalid: "The file was not accepted. Check that it is a valid PDF, JPG or PNG." },
};

for (const locale of ["ar", "en"] as const) {
  test(`item 10 a refused file is explained in the language of /${locale}/documents, on both forms`, async ({ page, request }) => {
    const student = await registerStudent(request);
    await openDocuments(page, student.email, locale);
    const popup = page.locator(".swal2-popup");
    for (const [file, message] of [[sizedPng(16), UPLOAD_MESSAGES[locale].tooLarge], [BAD_FILES[2].file, UPLOAD_MESSAGES[locale].invalid]] as const) {
      // The additional documents form.
      await uploadOptional(page, file);
      await expect(popup).toContainText(message);
      await expect(popup).not.toContainText(/kilobytes|The file field/);
      await page.locator(".swal2-confirm").click();
      await expect(popup).toHaveCount(0);

      // The upload card at the top of the page.
      const card = page.locator("div.rounded-2xl", { has: page.locator('input[type="file"]') }).filter({ hasNot: page.locator("form") }).first();
      await card.locator("select").selectOption({ value: String(typeId("other")) });
      await card.locator('input[type="file"]').setInputFiles(file);
      await card.locator("button").last().click();
      await expect(toast(page, message)).toBeVisible();
    }
    expect(documentsOf(student.email)).toEqual([]);
  });
}

test("item 11 an uploaded file shows as uploaded, can be replaced, and survives a reload", async ({ page, request }) => {
  const student = await registerStudent(request);
  await saveRecord(request, student);
  await toDocumentsStep(page, student.email);
  await upload(page, ID_FRONT, { name: "first.png", mimeType: "image/png", buffer: png() });
  const id = applicationOf(student.email)!.id;
  const first = attachedTo(id).find((d) => d.type === "national_id_front")!.id;

  await expect(row(page, ID_FRONT).getByRole("button", { name: step.replaceFile })).toBeVisible();
  await row(page, ID_FRONT).locator('input[type="file"]').setInputFiles({ name: "second.pdf", mimeType: "application/pdf", buffer: pdf() });
  await expect(row(page, ID_FRONT)).toContainText("second.pdf");
  const attached = attachedTo(id).filter((d) => d.type === "national_id_front");
  expect(attached).toHaveLength(1);
  expect(attached[0].id).not.toBe(first);

  await page.reload();
  await page.waitForLoadState("networkidle");
  await page.getByTestId("secondary-stage").locator('button[type="submit"]').click();
  await expect(page.getByTestId("secondary-stage")).toBeHidden();
  await advanceTo(page, "المستندات");
  await expect(row(page, ID_FRONT)).toContainText(step.uploaded);
});

for (const section of ["main list", "additional documents"] as const) {
  test(`item 11 a document is listed with its state and can be deleted from the ${section}`, async ({ page, request }) => {
    const student = await registerStudent(request);
    await rawUpload(request, student.token, typeId("medical_report"), { name: "report.pdf", mimeType: "application/pdf", buffer: pdf() });
    await login(page, student.email);
    await page.goto("/ar/documents");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("قيد المراجعة").first()).toBeVisible();
    const buttons = page.locator(`button[title="${ar.documents.page.button2}"]`);
    await expect(buttons).toHaveCount(2);
    await buttons.nth(section === "main list" ? 0 : 1).click();
    if (section === "additional documents") await page.locator(".swal2-confirm").click();
    await expect(buttons).toHaveCount(0);
    expect(documentsOf(student.email)).toEqual([]);
  });
}

test("item 11 both upload forms of the documents page are emptied after a success and take the next file", async ({ page, request }) => {
  const student = await registerStudent(request);
  await openDocuments(page, student.email);

  const form = page.locator("form", { has: page.locator('input[type="file"]') });
  for (const [index, type] of ["other", "medical_report"].entries()) {
    await form.locator("select").selectOption({ value: String(typeId(type)) });
    await form.locator('input[type="file"]').setInputFiles(fixture("certificate.pdf"));
    await form.locator('button[type="submit"]').click();
    await page.locator(".swal2-confirm").click();
    await expect(form.locator('input[type="file"]')).toHaveValue("");
    await expect.poll(() => documentsOf(student.email).length).toBe(index + 1);
  }

  const card = page.locator("div.rounded-2xl", { has: page.locator('input[type="file"]') }).filter({ hasNot: page.locator("form") }).first();
  await card.locator("select").selectOption({ value: String(typeId("other")) });
  for (const count of [3, 4]) {
    // The same file twice: an emptied field takes it again.
    await card.locator('input[type="file"]').setInputFiles(fixture("certificate.pdf"));
    await card.locator("button").last().click();
    await expect(card.locator('input[type="file"]')).toHaveValue("");
    await expect.poll(() => documentsOf(student.email).length).toBe(count);
  }
});

test("the additional documents section offers and lists optional documents only", async ({ page, request }) => {
  const student = await registerStudent(request);
  for (const type of ["national_id_front", "high_school_certificate", "medical_report"]) {
    expect((await rawUpload(request, student.token, typeId(type), { name: `${type}.pdf`, mimeType: "application/pdf", buffer: pdf() })).status()).toBe(201);
  }
  await openDocuments(page, student.email);

  const section = page.locator("section", { has: page.locator("form") }).last();
  const options = await section.locator("select option").allInnerTexts();
  for (const required of [ID_FRONT, ID_BACK, CERTIFICATE, PASSPORT]) expect(options).not.toContain(required);
  expect(options).toContain("تقرير طبي");
  await expect(section).toContainText("تقرير طبي");
  await expect(section.locator("p.font-bold")).toHaveText(["تقرير طبي"]);

  // The required ones are still listed, once, in the main list.
  const buttons = page.locator(`button[title="${ar.documents.page.button2}"]`);
  await expect(buttons).toHaveCount(4);
});

test("item 12 typed data: the certificate cannot be pledged and must be uploaded, the ID card can be pledged", async ({ page, request }) => {
  const student = await registerStudent(request);
  await toDocumentsStep(page, student.email);
  await expect(row(page, CERTIFICATE).locator('input[type="checkbox"]')).toHaveCount(0);
  await expect(row(page, CERTIFICATE)).toContainText(step.certificateNoPledge);
  await page.getByRole("button", { name: step.pledgeAll }).click();
  await nextButton(page).click();
  await expect(toast(page, step.certificateRequiredError)).toBeVisible();
  await expect(stepHeading(page)).toContainText("المستندات");

  // The server says the same.
  const id = applicationOf(student.email)!.id;
  const response = await request.put(`${API_URL}/api/v1/student/applications/${id}/document-pledges`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${student.token}` },
    data: { document_type_ids: [typeId("high_school_certificate")] },
  });
  expect(response.status()).toBe(422);

  await upload(page, CERTIFICATE, "certificate.pdf");
  await goNext(page);
});

test("item 12 imported record: every required document, the certificate included, accepts a pledge", async ({ page, request }) => {
  const student = await registerImportedStudent(request);
  await login(page, student.email);
  await page.goto("/ar/application");
  await page.getByTestId("secondary-stage").locator("button").last().click();
  await expect(page.getByTestId("secondary-stage")).toBeHidden();
  await advanceTo(page, "المستندات");
  for (const name of [CERTIFICATE, ID_FRONT, ID_BACK]) await expect(row(page, name).locator('input[type="checkbox"]')).toHaveCount(1);
  await page.getByRole("button", { name: step.pledgeAll }).click();
  await goNext(page);
});

test("item 13 optional documents ask for nothing and may still be uploaded", async ({ page, request }) => {
  const student = await registerStudent(request);
  await toDocumentsStep(page, student.email);
  const optional = row(page, "تقرير طبي");
  await expect(optional).toContainText(step.optional);
  await expect(optional.locator('input[type="checkbox"]')).toHaveCount(0);
  await upload(page, CERTIFICATE, "certificate.pdf");
  await page.getByRole("button", { name: step.pledgeAll }).click();
  await upload(page, "تقرير طبي", "certificate.pdf");
  await goNext(page);
  expect(attachedTo(applicationOf(student.email)!.id).map((d) => d.type)).toContain("medical_report");
});

test.describe("with the production rate limits", () => {
  let stop: () => void;
  test.beforeAll(async () => {
    stop = await startPersistentCacheBackend();
  });
  test.afterAll(() => stop());

  test("item 09 a student can upload all of the wizard documents within one minute", async ({ page, request }) => {
    const student = await registerStudent(request);
    await saveRecord(request, student);
    await createDraft(request, student);
    await page.route(`${API_URL}/api/v1/**`, (route) => route.continue({ url: route.request().url().replace(API_URL, LIMITED_API) }));
    const limited: string[] = [];
    page.on("response", (response) => {
      if (response.status() === 429) limited.push(`${response.request().method()} ${new URL(response.url()).pathname}`);
    });
    await toDocumentsStep(page, student.email);
    for (const name of [ID_FRONT, ID_BACK, CERTIFICATE, "تقرير طبي", "شهادة الميلاد", "إثبات دخل"]) {
      await row(page, name).locator('input[type="file"]').setInputFiles(fixture("certificate.pdf"));
      await expect(row(page, name), `${name}; refused: ${limited.join(", ")}`).toContainText(step.uploaded, { timeout: 8_000 });
    }
    expect(limited).toEqual([]);
  });

  /** Sends the requests of the page to the backend that enforces the rate limits. */
  async function onLimitedBackend(page: Page) {
    await page.route(`${API_URL}/api/v1/**`, (route) => route.continue({ url: route.request().url().replace(API_URL, LIMITED_API) }));
  }

  async function uploadOnDocumentsPage(page: Page, type: string) {
    const form = page.locator("form", { has: page.locator('input[type="file"]') });
    await form.locator("select").selectOption({ value: String(typeId(type)) });
    await form.locator('input[type="file"]').setInputFiles([]);
    await form.locator('input[type="file"]').setInputFiles(fixture("certificate.pdf"));
    await form.locator('button[type="submit"]').click();
    await expect(page.locator(".swal2-popup")).toBeVisible();
  }

  test("item 09 five uploads in a row on the documents page within one minute all succeed", async ({ page, request }) => {
    const student = await registerStudent(request);
    await onLimitedBackend(page);
    await login(page, student.email);
    await page.goto("/ar/documents");
    await page.waitForLoadState("networkidle");
    const types = ["birth_certificate", "medical_report", "other", "death_certificate", "income_proof"];
    for (const [index, type] of types.entries()) {
      await uploadOnDocumentsPage(page, type);
      await expect(page.locator(".swal2-icon-success"), `upload ${index + 1}`).toBeVisible({ timeout: 3_000 });
      await page.locator(".swal2-confirm").click();
      await expect(page.locator(".swal2-popup")).toHaveCount(0);
      await page.waitForLoadState("networkidle");
    }
    expect(documentsOf(student.email)).toHaveLength(types.length);
  });

  test("item 09 ten uploads a minute are taken, the eleventh is refused in Arabic", async ({ page, request }) => {
    const student = await registerStudent(request);
    const headers = { Accept: "application/json", Authorization: `Bearer ${student.token}` };
    for (let upload = 1; upload <= 10; upload += 1) {
      const response = await request.post(`${LIMITED_API}/api/v1/student/documents`, {
        headers,
        multipart: { document_type_id: String(typeId("other")), file: { name: "certificate.pdf", mimeType: "application/pdf", buffer: pdf() } },
      });
      expect(response.status(), `upload ${upload}`).toBe(201);
    }
    await onLimitedBackend(page);
    await login(page, student.email);
    await page.goto("/ar/documents");
    await page.waitForLoadState("networkidle");
    await uploadOnDocumentsPage(page, "other");
    await expect(page.locator(".swal2-popup")).toContainText("محاولات كثيرة. يرجى المحاولة لاحقاً.");
    await expect(page.locator(".swal2-popup")).not.toContainText("Too Many");
    expect(documentsOf(student.email)).toHaveLength(10);
  });
});
