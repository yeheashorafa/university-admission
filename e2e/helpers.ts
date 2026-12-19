import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test as base, type APIRequestContext, type Page } from "@playwright/test";
import ar from "../src/messages/ar.json";
import { API_URL, BACKEND_DIR, BACKEND_ENV, STUDENT_PASSWORD } from "./env";

export { expect, ar };

/** Every test runs with the network closed to anything outside this machine. */
export const test = base.extend<{ localOnly: void }>({
  localOnly: [
    async ({ context }, use) => {
      await context.route(
        (url) => !["127.0.0.1", "localhost"].includes(url.hostname),
        (route) => route.abort(),
      );
      await use();
    },
    { auto: true },
  ],
});

export const fixture = (name: string) => path.join(__dirname, "fixtures", name);

/** Evaluates a PHP expression against the test database and returns it decoded. */
export function fromDatabase<T>(php: string): T {
  const output = execFileSync("php", ["artisan", "tinker", "--execute", `echo json_encode(${php});`], {
    cwd: BACKEND_DIR,
    env: { ...process.env, ...BACKEND_ENV },
    encoding: "utf8",
  });
  return JSON.parse(output.trim()) as T;
}

export type Student = { email: string; token: string; nationalId: string };

let sequence = 0;

export async function api<T = Record<string, unknown>>(
  request: APIRequestContext,
  method: "get" | "post" | "put",
  url: string,
  token: string | null,
  options: { data?: unknown; multipart?: Record<string, string | { name: string; mimeType: string; buffer: Buffer }> } = {},
): Promise<T> {
  const response = await request[method](`${API_URL}/api/v1${url}`, {
    ...options,
    headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  expect(response.ok(), `${method} ${url}: ${response.status()} ${await response.text()}`).toBeTruthy();
  const text = await response.text();
  return (text ? JSON.parse(text).data : null) as T;
}

/** The path of the confirmation link emailed to the address: the queued email is sent to the log, then read. */
export function confirmationPath(email: string): string {
  execFileSync("php", ["artisan", "queue:work", "database", "--stop-when-empty"], { cwd: BACKEND_DIR, env: { ...process.env, ...BACKEND_ENV } });
  const log = readFileSync(path.join(BACKEND_DIR, "storage/logs/laravel.log"), "utf8");
  const mail = log.slice(log.lastIndexOf(`To: ${email}`)).replace(/=\r?\n/g, "").replace(/=3D/g, "=");
  const token = /\/verify-email\?token=([A-Za-z0-9]{64})/.exec(mail);
  expect(token, `no confirmation email for ${email}`).not.toBeNull();
  return `/ar/verify-email?token=${token![1]}`;
}

/** A new account with no imported record. */
export async function registerStudent(request: APIRequestContext): Promise<Student> {
  sequence += 1;
  const unique = `${Date.now() % 1_000_000}${sequence}`.padStart(8, "0").slice(-8);
  const email = `student${unique}@e2e.test`;
  const nationalId = `9${unique}`;
  await api(request, "post", "/auth/register", null, {
    data: {
      has_palestinian_id: true,
      current_residence: "inside_gaza",
      national_id: nationalId,
      email,
      phone: `059${unique.slice(-7)}`,
      password: STUDENT_PASSWORD,
      password_confirmation: STUDENT_PASSWORD,
      name: "ريم خالد سامي حداد",
      name_en: "Reem Khaled Sami Haddad",
    },
  });
  // The account exists once the emailed link is opened; then the new student signs in.
  const token = confirmationPath(email).split("token=")[1];
  await api(request, "post", "/auth/register/confirm", null, { data: { token } });
  const data = await api<{ access_token: string }>(request, "post", "/auth/login", null, { data: { email, password: STUDENT_PASSWORD } });
  return { email, token: data.access_token, nationalId };
}

export async function login(page: Page, email: string, password = STUDENT_PASSWORD) {
  await page.goto("/ar/login");
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/dashboard/);
}

export async function scientificBranchId(request: APIRequestContext): Promise<number> {
  const list = await api<{ data: { id: number; name_ar: string }[] }>(request, "get", "/public/branches", null);
  return list.data.find((branch) => branch.name_ar.includes("العلمي"))!.id;
}

export async function saveRecord(request: APIRequestContext, student: Student, average = 91) {
  await api(request, "put", "/student/secondary-record", student.token, {
    data: { graduation_year: new Date().getFullYear(), branch_id: await scientificBranchId(request), gender: "female", average, full_name_ar: "ريم خالد سامي حداد" },
  });
}

/** Types the secondary school data in the first stage of the wizard. */
export async function fillSecondaryStage(page: Page, average: string) {
  const stage = page.getByTestId("secondary-stage");
  await expect(stage.locator("#stage-year")).toBeVisible();
  await expect(stage.locator("#stage-branch option", { hasText: "العلمي" })).toBeAttached();
  await stage.locator("#stage-year").selectOption(String(new Date().getFullYear()));
  const branch = await stage.locator("#stage-branch option", { hasText: "العلمي" }).getAttribute("value");
  await stage.locator("#stage-branch").selectOption(branch!);
  await stage.locator('input[name="stage-gender"]').nth(1).check();
  await stage.locator("#stage-average").fill(average);
  await stage.locator('button[type="submit"]').click();
  await expect(stage).toBeHidden();
}

export const stepHeading = (page: Page) => page.locator("h3").first();
export const nextButton = (page: Page) => page.getByRole("button", { name: "التالي", exact: true });
export const submitButton = (page: Page) => page.getByRole("button", { name: /اعتماد وإرسال الطلب/ });

/** Fills whatever the current step still needs: every visible empty field, the program, the files. */
export async function fillStep(page: Page) {
  const heading = await stepHeading(page).innerText();

  if (heading.includes("رغبات")) {
    const added = page.getByRole("button", { name: ar.application.preferences.added, exact: true });
    await page.getByRole("button", { name: "كلية الآداب" }).click();
    const add = page.getByRole("button", { name: ar.application.preferences.addToPreference, exact: true });
    await expect(add.or(added).first()).toBeVisible();
    if ((await added.count()) === 0) await add.first().click();
    return;
  }

  if (heading.includes("الصورة")) {
    await page.locator('input[type="file"]').first().setInputFiles(fixture("photo.png"));
    // Next is refused until the upload has finished.
    await expect(page.getByText(ar.application.steps.photo.photoSelected)).toBeVisible();
    return;
  }

  if (heading.includes("المستندات")) {
    const certificate = page.locator("tr", { hasText: "شهادة الثانوية العامة" }).locator('input[type="file"]');
    if (await certificate.count()) {
      const uploaded = page.waitForResponse((response) => response.url().includes("/student/documents") && response.request().method() === "POST");
      await certificate.setInputFiles(fixture("certificate.pdf"));
      await uploaded;
      await expect(page.locator("tr", { hasText: "شهادة الثانوية العامة" })).toContainText(ar.application.steps.documents.uploaded);
    }
    await page.waitForLoadState("networkidle");
    const pledgeAll = page.getByRole("button", { name: /للجميع/ });
    if (await pledgeAll.count()) await pledgeAll.click();
    await page.waitForLoadState("networkidle");
    return;
  }

  // Twice: some lists (city, area) fill only after the field above them is chosen.
  for (let pass = 0; pass < 3; pass += 1) {
    const fields = page.locator("input:visible, select:visible, textarea:visible");
    for (let index = 0; index < (await fields.count()); index += 1) {
      const field = fields.nth(index);
      const info = await field.evaluate((element: HTMLInputElement) => ({
        tag: element.tagName,
        type: element.type,
        empty: !element.value,
        locked: element.disabled || element.readOnly,
        label: element.closest("div")?.querySelector("label")?.textContent ?? element.name ?? "",
        option: element.tagName === "SELECT" ? Array.from((element as unknown as HTMLSelectElement).options).find((o) => o.value)?.value : undefined,
      }));
      if (info.locked || !info.empty || ["checkbox", "radio", "file"].includes(info.type)) continue;
      if (info.tag === "SELECT") {
        if (info.option) await field.selectOption(info.option);
      } else if (info.type === "date") await field.fill("2007-05-01");
      else if (info.type === "tel" || /هاتف|جوال|محمول/.test(info.label)) await field.fill("0599000111");
      else if (info.type === "email") await field.fill("guardian@e2e.test");
      else if (/هوية/.test(info.label)) await field.fill("911111111");
      else if (/بالإنجليزية|\(E/.test(info.label)) await field.fill("Sami");
      else await field.fill("سامي حداد");
    }
  }
}

/** Presses next and waits for another step (saving happens in between). */
export async function goNext(page: Page) {
  const before = await stepHeading(page).innerText();
  await nextButton(page).click();
  await expect(stepHeading(page)).not.toHaveText(before, { timeout: 60_000 });
}

/** Completes steps until the heading contains `title`. */
export async function advanceTo(page: Page, title: string) {
  for (let step = 0; step < 14; step += 1) {
    await expect(stepHeading(page)).toBeVisible();
    await page.waitForLoadState("networkidle");
    if ((await stepHeading(page).innerText()).includes(title)) return;
    await fillStep(page);
    await goNext(page);
  }
  throw new Error(`Never reached the step "${title}"`);
}

export async function confirmAndSubmit(page: Page) {
  for (const box of await page.locator('input[type="checkbox"]:visible').all()) await box.check();
  await expect(submitButton(page)).toBeEnabled();
  await submitButton(page).click();
  await page.waitForURL(/\/applications(\/|$|\?)|\/submitted/, { timeout: 60_000 });
}

/** A submitted application with a typed record, built through the API. */
export async function submittedApplication(request: APIRequestContext, student: Student, average = 91): Promise<number> {
  await saveRecord(request, student, average);
  const cycle = fromDatabase<number>("App\\Models\\AdmissionCycle::where('is_active', true)->value('id')");
  const type = fromDatabase<number>("App\\Models\\ApplicationType::query()->value('id')");
  const application = await api<{ id: number }>(request, "post", "/student/applications", student.token, { data: { admission_cycle_id: cycle, application_type_id: type } });
  const eligibility = await api<{ eligible_program_ids: number[] }>(request, "get", `/student/eligibility?admission_cycle_id=${cycle}`, student.token);
  await api(request, "put", `/student/applications/${application.id}/preferences`, student.token, { data: { program_ids: eligibility.eligible_program_ids.slice(0, 1) } });
  const certificate = fromDatabase<number>("App\\Models\\DocumentType::where('name', 'high_school_certificate')->value('id')");
  const document = await api<{ id: number }>(request, "post", "/student/documents", student.token, {
    multipart: { document_type_id: String(certificate), file: { name: "certificate.pdf", mimeType: "application/pdf", buffer: readFileSync(fixture("certificate.pdf")) } },
  });
  await api(request, "post", `/student/applications/${application.id}/documents/${document.id}/attach`, student.token);
  // The ID card is required too: pledged here, to be uploaded later.
  const idCard = fromDatabase<number[]>("App\\Models\\DocumentType::whereIn('name', ['national_id_front', 'national_id_back'])->pluck('id')");
  await api(request, "put", `/student/applications/${application.id}/document-pledges`, student.token, { data: { document_type_ids: idCard } });
  await api(request, "post", `/student/applications/${application.id}/submit`, student.token);
  return application.id;
}
