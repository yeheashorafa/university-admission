import { appendFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { APIRequestContext, Page } from "@playwright/test";
import { api, confirmationPath, expect, fromDatabase, saveRecord, scientificBranchId } from "./helpers";
import { BACKEND_DIR, STUDENT_PASSWORD } from "./env";

export { api, expect, fromDatabase };
export { test } from "./helpers";
export { default as ar } from "../src/messages/ar.json";

/** Every account the role scenarios create is written here, so that the cleanup knows exactly what to delete. */
export const ACCOUNT_LIST = path.join(BACKEND_DIR, "reports/qa-accounts-2026-12-22.jsonl");
export const STAFF_PASSWORD = "qa-Staff-pass-1";

export type Role = "admission_employee" | "department_head" | "admission_dean" | "admin" | "student";
export type QaAccount = { id: number; name: string; email: string; role: Role; password: string };

let counter = 0;
const stamp = () => `${Date.now().toString(36)}${(counter += 1)}`;

function record(account: QaAccount) {
  mkdirSync(path.dirname(ACCOUNT_LIST), { recursive: true });
  if (!existsSync(ACCOUNT_LIST)) writeFileSync(ACCOUNT_LIST, "");
  appendFileSync(ACCOUNT_LIST, `${JSON.stringify({ ...account, password: undefined, created_at: new Date().toISOString() })}\n`);
}

const FACTORY_STATE: Record<Exclude<Role, "student">, string> = {
  admission_employee: "admissionEmployee",
  department_head: "departmentHead",
  admission_dean: "admissionDean",
  admin: "admin",
};

/** A staff account named qa-… on example.test; written to the account list before anything uses it. */
export function qaStaff(role: Exclude<Role, "student">, label = role): QaAccount {
  const id = stamp();
  const email = `qa-${label.replace(/_/g, "-")}-${id}@example.test`;
  const name = `qa-${label.replace(/_/g, "-")}-${id}`;
  const userId = fromDatabase<number>(
    `App\\Models\\User::factory()->${FACTORY_STATE[role]}()->create(['name' => '${name}', 'email' => '${email}', 'password' => '${STAFF_PASSWORD}', 'is_active' => true])->id`,
  );
  const account = { id: userId, name, email, role, password: STAFF_PASSWORD };
  record(account);
  return account;
}

export type QaStudent = QaAccount & { token: string; nationalId: string };

/** A student with no imported record, confirmed through the emailed link and named qa-student-…. */
export async function qaStudent(request: APIRequestContext): Promise<QaStudent> {
  const id = stamp();
  const digits = String(Date.now() % 100_000_000).padStart(8, "0");
  const email = `qa-student-${id}@example.test`;
  const nationalId = `9${digits}`;
  await api(request, "post", "/auth/register", null, {
    data: {
      has_palestinian_id: true,
      current_residence: "inside_gaza",
      national_id: nationalId,
      email,
      phone: `059${digits.slice(-7)}`,
      name: "ريم خالد سامي حداد",
      name_en: "Reem Khaled Sami Haddad",
    },
  });
  const token = confirmationPath(email).split("token=")[1];
  await api(request, "post", "/auth/register/confirm", null, { data: { token, password: STUDENT_PASSWORD, password_confirmation: STUDENT_PASSWORD } });
  const name = `qa-student-${id}`;
  const userId = fromDatabase<number>(`(function () { $u = App\\Models\\User::where('email', '${email}')->firstOrFail(); $u->update(['name' => '${name}']); return $u->id; })()`);
  const data = await api<{ access_token: string }>(request, "post", "/auth/login", null, { data: { email, password: STUDENT_PASSWORD } });
  const account = { id: userId, name, email, role: "student" as const, password: STUDENT_PASSWORD };
  record(account);
  return { ...account, token: data.access_token, nationalId };
}

export async function tokenOf(request: APIRequestContext, account: QaAccount): Promise<string> {
  const data = await api<{ access_token: string }>(request, "post", "/auth/login", null, { data: { email: account.email, password: account.password } });
  return data.access_token;
}

/** Signs in on the login page; the staff land under /admin. */
export async function signIn(page: Page, account: QaAccount, landing: RegExp = /\/admin/) {
  await page.goto("/ar/login");
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(account.email);
  await page.locator("#password").fill(account.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(landing);
}

/** A submitted application of a new student, built through the API, moved to `status` and given to `reviewer`. */
export async function applicationFor(
  request: APIRequestContext,
  reviewer: QaAccount | null,
  options: { status?: string; average?: number; confirmed?: boolean; student?: QaStudent; photo?: boolean; complete?: boolean } = {},
): Promise<{ id: number; student: QaStudent }> {
  const student = options.student ?? (await qaStudent(request));
  await saveRecord(request, student, options.average ?? 91);
  const cycle = fromDatabase<number>("App\\Models\\AdmissionCycle::where('is_active', true)->value('id')");
  const type = fromDatabase<number>("App\\Models\\ApplicationType::where('is_active', true)->value('id')");
  const application = await api<{ id: number }>(request, "post", "/student/applications", student.token, { data: { admission_cycle_id: cycle, application_type_id: type } });
  const eligibility = await api<{ eligible_program_ids: number[] }>(request, "get", `/student/eligibility?admission_cycle_id=${cycle}`, student.token);
  await api(request, "put", `/student/applications/${application.id}/preferences`, student.token, { data: { program_ids: eligibility.eligible_program_ids.slice(0, 1) } });
  const certificate = await uploadDocument(request, student, application.id, "high_school_certificate");
  void certificate;
  if (options.photo) await uploadDocument(request, student, application.id, "personal_photo");
  if (options.complete) {
    // Both faces of the ID card are uploaded, so that the application can be forwarded once they are verified.
    await uploadDocument(request, student, application.id, "national_id_front");
    await uploadDocument(request, student, application.id, "national_id_back");
  } else {
    const idCard = fromDatabase<number[]>("App\\Models\\DocumentType::whereIn('name', ['national_id_front', 'national_id_back'])->pluck('id')");
    await api(request, "put", `/student/applications/${application.id}/document-pledges`, student.token, { data: { document_type_ids: idCard } });
  }
  await api(request, "post", `/student/applications/${application.id}/submit`, student.token);
  // Assigned by hand: the automatic choice would pick an account that is not ours.
  const reviewerPhp = reviewer ? String(reviewer.id) : "null";
  const statusPhp = options.status ? `'${options.status}'` : "'under_review'";
  fromDatabase(`(function () { $a = App\\Models\\Application::findOrFail(${application.id}); $a->forceFill(['assigned_reviewer_id' => ${reviewerPhp}, 'status' => ${statusPhp}])->save(); return 1; })()`);
  return { id: application.id, student };
}

/** Uploads a certificate-like file of the given type and attaches it to the application. */
export async function uploadDocument(request: APIRequestContext, student: QaStudent, applicationId: number, type: string): Promise<number> {
  const { readFileSync } = await import("node:fs");
  const typeId = fromDatabase<number>(`App\\Models\\DocumentType::where('name', '${type}')->value('id')`);
  const document = await api<{ id: number }>(request, "post", "/student/documents", student.token, {
    multipart: { document_type_id: String(typeId), file: { name: "certificate.pdf", mimeType: "application/pdf", buffer: readFileSync(path.join(__dirname, "fixtures/certificate.pdf")) } },
  });
  await api(request, "post", `/student/applications/${applicationId}/documents/${document.id}/attach`, student.token);
  return document.id;
}

/** The status of the application, read from the database. */
export const statusOf = (id: number) => fromDatabase<string>(`App\\Models\\Application::findOrFail(${id})->status->value`);

/** Raw API call with the status code kept, for the scenarios whose point is a refusal. */
export async function status(request: APIRequestContext, method: "get" | "post" | "put" | "patch" | "delete", url: string, token: string, data?: unknown): Promise<number> {
  const { API_URL } = await import("./env");
  const response = await request[method](`${API_URL}/api/v1${url}`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, data });
  return response.status();
}

export { scientificBranchId };

/** Confirms the secondary school record of a student, as the employee review would. */
export function confirmRecord(studentId: number) {
  fromDatabase(`(function () { App\\Models\\SecondarySchoolRecord::where('user_id', ${studentId})->update(['verification_status' => 'confirmed', 'confirmed_at' => now()]); return 1; })()`);
}

/** The API base used by the specs for raw requests. */
export const API = "http://127.0.0.1:8010/api/v1";

/** The number shown for the application in the lists. */
export const numberOf = (id: number) => fromDatabase<string>(`App\\Models\\Application::findOrFail(${id})->application_number`);

/**
 * Applications written straight to the database, each owned by a new qa-seed student on example.test
 * (recorded in the account list), on the real cycle, program and type, so no stray account or catalog row is made.
 * `attributes` is a PHP array literal merged over the defaults, e.g. "['assigned_reviewer_id' => 5]".
 */
export function seedApplications(count: number, status: string, attributes = "[]"): number[] {
  return fromDatabase<number[]>(`(function () {
    $ids = [];
    $cycle = App\\Models\\AdmissionCycle::where('is_active', true)->value('id');
    $program = App\\Models\\Program::where('is_active', true)->value('id');
    $type = App\\Models\\ApplicationType::query()->value('id');
    for ($i = 0; $i < ${count}; $i++) {
      $tag = Illuminate\\Support\\Str::lower(Illuminate\\Support\\Str::random(8));
      $user = App\\Models\\User::factory()->student()->create(['name' => 'qa-seed-'.$tag, 'email' => 'qa-seed-'.$tag.'@example.test']);
      file_put_contents(${JSON.stringify(ACCOUNT_LIST)}, json_encode(['id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'role' => 'student', 'created_at' => now()->toIso8601String()]).PHP_EOL, FILE_APPEND);
      $application = App\\Models\\Application::factory()->create(array_merge(['user_id' => $user->id, 'admission_cycle_id' => $cycle, 'program_id' => $program, 'application_type_id' => $type, 'status' => '${status}'], ${attributes}));
      // The trail the real workflow writes, dated at submission, so no screen meets a decision without a history row.
      $trail = match ($application->status->value) {
        'draft' => [],
        'submitted' => ['submitted'],
        'under_review' => ['submitted', 'under_review'],
        'forwarded_to_department_head' => ['submitted', 'under_review', 'forwarded_to_department_head'],
        'returned_for_revision' => ['submitted', 'under_review', 'returned_for_revision'],
        'cancelled' => ['submitted', 'cancelled'],
        default => ['submitted', 'under_review', 'forwarded_to_department_head', $application->status->value],
      };
      $at = $application->submitted_at ?? now();
      $old = 'draft';
      foreach ($trail as $step) {
        App\\Models\\ApplicationStatusHistory::query()->forceCreate(['application_id' => $application->id, 'old_status' => $old, 'new_status' => $step, 'changed_by' => null, 'created_at' => $at, 'updated_at' => $at]);
        $old = $step;
      }
      $ids[] = $application->id;
    }
    return $ids;
  })()`);
}

/** Everything the employee must have done before forwarding: the record confirmed and every document verified. */
export function readyToForward(studentId: number, reviewerId: number) {
  confirmRecord(studentId);
  fromDatabase(`(function () { App\\Models\\Document::where('user_id', ${studentId})->update(['status' => 'verified', 'verified_by' => ${reviewerId}]); return 1; })()`);
}
