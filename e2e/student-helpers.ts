import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import type { APIRequestContext, Page } from "@playwright/test";
import { API_URL, BACKEND_DIR, BACKEND_ENV, EMPLOYEE, STUDENT_PASSWORD } from "./env";
import { api, confirmationPath, expect, fixture, fromDatabase, type Student } from "./helpers";

let sequence = 0;

/** Eight digits that no other test of this run or an earlier one has used. */
export function unique(): string {
  sequence += 1;
  return `${Date.now() % 1_000_000}${sequence}${Math.floor(Math.random() * 90 + 10)}`.slice(-8).padStart(8, "1");
}

export const png = () => readFileSync(fixture("photo.png"));
export const pdf = () => readFileSync(fixture("certificate.pdf"));

export const toast = (page: Page, text: string | RegExp) => page.locator("[data-sonner-toast]", { hasText: text }).first();

export const typeId = (name: string) => fromDatabase<number>(`App\\Models\\DocumentType::where('name', '${name}')->value('id')`);

export const userId = (email: string) => fromDatabase<number>(`App\\Models\\User::where('email', '${email}')->value('id')`);

export const documentsOf = (email: string) =>
  fromDatabase<{ id: number; type: string }[]>(
    `App\\Models\\Document::where('user_id', App\\Models\\User::where('email', '${email}')->value('id'))->with('documentType')->orderBy('id')->get()->map(fn ($d) => ['id' => $d->id, 'type' => $d->documentType->name])`,
  );

export const attachedTo = (applicationId: number | string) =>
  fromDatabase<{ id: number; type: string }[]>(
    `App\\Models\\Application::find(${applicationId})->documents()->with('documentType')->get()->map(fn ($d) => ['id' => $d->id, 'type' => $d->documentType->name])`,
  );

/**
 * Gives the application to the shared employee. The server assigns the least busy reviewer, so once other
 * specs of the same run have created employees, it is usually one of those.
 */
export const assignToSharedEmployee = (applicationId: number) =>
  fromDatabase<boolean>(`App\\Models\\Application::find(${applicationId})->forceFill(['assigned_reviewer_id' => ${userId(EMPLOYEE.email)}])->save()`);

export const applicationOf = (email: string) =>
  fromDatabase<{ id: number; status: string } | null>(
    `(($a = App\\Models\\Application::where('user_id', App\\Models\\User::where('email', '${email}')->value('id'))->latest('id')->first()) ? ['id' => $a->id, 'status' => $a->status->value] : null)`,
  );

/** A student who registers with a passport instead of a national ID. */
export async function registerPassportStudent(request: APIRequestContext): Promise<Student & { passport: string }> {
  const id = unique();
  const email = `passport${id}@e2e.test`;
  const passport = `P${id}`;
  await api(request, "post", "/auth/register", null, {
    data: { has_palestinian_id: false, current_residence: "outside_gaza", passport_number: passport, email, phone: `058${id.slice(-7)}`, name: "ريم خالد سامي حداد", name_en: "Reem Khaled Sami Haddad" },
  });
  const token = confirmationPath(email).split("token=")[1];
  await api(request, "post", "/auth/register/confirm", null, { data: { token, password: STUDENT_PASSWORD, password_confirmation: STUDENT_PASSWORD } });
  const data = await api<{ access_token: string }>(request, "post", "/auth/login", null, { data: { email, password: STUDENT_PASSWORD } });
  return { email, token: data.access_token, nationalId: "", passport };
}

/** A student whose secondary school record was imported by the university before registering. */
export async function registerImportedStudent(request: APIRequestContext): Promise<Student> {
  const id = unique();
  const nationalId = `8${id}`;
  const email = `imported${id}@e2e.test`;
  fromDatabase(
    `App\\Models\\PendingSecondarySchoolRecord::factory()->create(['national_id' => '${nationalId}', 'passport_number' => null, 'branch_id' => App\\Models\\Branch::get()->first(fn ($b) => str_contains($b->getTranslation('name', 'ar'), 'العلمي'))->id, 'average' => 92.5, 'gender' => 'female', 'graduation_year' => ${new Date().getFullYear()}, 'first_name_ar' => 'ليان', 'father_name_ar' => 'محمود', 'grandfather_name_ar' => 'علي', 'family_name_ar' => 'النجار', 'first_name_en' => 'Layan', 'father_name_en' => 'M', 'grandfather_name_en' => 'A', 'family_name_en' => 'Najjar'])->id`,
  );
  await api(request, "post", "/auth/register", null, {
    data: { has_palestinian_id: true, current_residence: "inside_gaza", national_id: nationalId, email, phone: `059${id.slice(-7)}` },
  });
  const token = confirmationPath(email).split("token=")[1];
  await api(request, "post", "/auth/register/confirm", null, { data: { token, password: STUDENT_PASSWORD, password_confirmation: STUDENT_PASSWORD } });
  const data = await api<{ access_token: string }>(request, "post", "/auth/login", null, { data: { email, password: STUDENT_PASSWORD } });
  return { email, token: data.access_token, nationalId };
}

export async function createDraft(request: APIRequestContext, student: Student): Promise<number> {
  const cycle = fromDatabase<number>("App\\Models\\AdmissionCycle::where('is_active', true)->value('id')");
  const type = fromDatabase<number>("App\\Models\\ApplicationType::query()->value('id')");
  const application = await api<{ id: number }>(request, "post", "/student/applications", student.token, { data: { admission_cycle_id: cycle, application_type_id: type } });
  return application.id;
}

export const rawPost = (request: APIRequestContext, url: string, token: string | null, data?: unknown) =>
  request.post(`${API_URL}/api/v1${url}`, { data, headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) } });

export const rawUpload = (request: APIRequestContext, token: string, documentTypeId: number, file: { name: string; mimeType: string; buffer: Buffer }) =>
  request.post(`${API_URL}/api/v1/student/documents`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, multipart: { document_type_id: String(documentTypeId), file } });

export const LIMITED_API = "http://127.0.0.1:8011";

/**
 * A second backend with a persistent cache, as in production: the shared test server uses the
 * array cache, which forgets rate limits and revoked tokens between requests.
 */
export async function startPersistentCacheBackend(): Promise<() => void> {
  const server = spawn("php", ["artisan", "serve", "--host=127.0.0.1", "--port=8011", "--no-reload"], {
    cwd: BACKEND_DIR,
    env: { ...process.env, ...BACKEND_ENV, CACHE_STORE: "database" },
    stdio: "ignore",
    detached: true,
  });
  await expect
    .poll(async () => fetch(`${LIMITED_API}/api/health`).then((r) => r.ok).catch(() => false), { timeout: 30_000 })
    .toBeTruthy();
  return () => {
    try {
      process.kill(-server.pid!);
    } catch {
      // already gone
    }
  };
}
