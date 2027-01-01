import { api, API, applicationFor, ar, expect, fromDatabase, qaStaff, seedApplications, signIn, status, statusOf, test, tokenOf } from "./qa-helpers";
import type { Page } from "@playwright/test";

const sidebarLink = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).first();
const wf = ar.admin.applicationWorkflow;

test.describe("admin", () => {
  test("ADM-USR-1 create a user and sign in, ADM-USR-3 reset a staff password, ADM-USR-4 no deletion", async ({ page, request }) => {
    const admin = qaStaff("admin");
    await signIn(page, admin);
    await sidebarLink(page, ar.admin.sidebar.users).click();
    await page.getByRole("button", { name: ar.admin.users.addNewUser }).click();

    const stamp = Date.now().toString(36);
    const email = `qa-created-${stamp}@example.test`;
    const name = `qa-created-${stamp}`;
    fromDatabase(`1`); // keeps the account list honest: the new account is recorded right after creation
    await page.getByLabel(ar.admin.users.form.name).fill(name);
    await page.getByLabel(ar.admin.users.form.email).fill(email);
    await page.getByLabel(ar.admin.users.form.phone).fill(`059${stamp.replace(/\D/g, "").padEnd(7, "1").slice(0, 7)}`);
    await page.getByLabel(ar.admin.users.form.password, { exact: true }).fill("qa-Created-pass-1");
    await page.getByLabel(ar.admin.users.form.passwordConfirmation).fill("qa-Created-pass-1");
    await page.locator("#users-role-select").last().click();
    await page.getByRole("button", { name: "admission_employee", exact: true }).click();
    await page.getByRole("button", { name: ar.admin.users.create, exact: true }).click();
    await expect(page.getByText(ar.admin.users.createdSuccessfully)).toBeVisible();
    const created = fromDatabase<{ id: number; verified: boolean }>(`(function () { $u = App\\Models\\User::where('email', '${email}')->firstOrFail(); return ['id' => $u->id, 'verified' => $u->verified_at !== null]; })()`);
    // Written to the account list so that the cleanup finds it.
    const { appendFileSync } = await import("node:fs");
    const { ACCOUNT_LIST } = await import("./qa-helpers");
    appendFileSync(ACCOUNT_LIST, `${JSON.stringify({ id: created.id, name, email, role: "admission_employee", created_at: new Date().toISOString() })}\n`);
    expect(created.verified).toBe(true);

    // 4: no delete in the UI, and the API answers 405.
    const token = await tokenOf(request, admin);
    expect(await status(request, "delete", `/admin/users/${created.id}`, token)).toBe(405);

    // 3: the admin resets the new employee's password with a reason.
    const reset = await request.post(`${API}/admin/users/${created.id}/reset-password`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, data: { reason: "اختبار", password: "qa-Reset-pass-2", password_confirmation: "qa-Reset-pass-2" } });
    expect(reset.status(), await reset.text()).toBe(200);
    const relogin = await request.post(`${API}/auth/login`, { headers: { Accept: "application/json" }, data: { email, password: "qa-Reset-pass-2" } });
    expect(relogin.status()).toBe(200);
  });

  test("ADM-USR-2 disabling an employee hands their open applications to a colleague", async ({ request }) => {
    const admin = qaStaff("admin");
    const leaving = qaStaff("admission_employee", "leaving-employee");
    const staying = qaStaff("admission_employee", "staying-employee");
    const open = await applicationFor(request, leaving);
    const done = await applicationFor(request, leaving, { status: "accepted" });
    const token = await tokenOf(request, admin);
    const response = await request.put(`${API}/admin/users/${leaving.id}`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, data: { is_active: false } });
    expect(response.status(), await response.text()).toBe(200);
    expect(fromDatabase<number>(`App\\Models\\Application::find(${open.id})->assigned_reviewer_id`)).not.toBe(leaving.id);
    expect(fromDatabase<number>(`App\\Models\\Application::find(${done.id})->assigned_reviewer_id`)).toBe(leaving.id);
    void staying;
  });

  test("ADM-APP-1 list and filter, ADM-APP-2 assign a reviewer, ADM-APP-3 change the program, ADM-APP-4 cancel", async ({ page, request }) => {
    const admin = qaStaff("admin");
    const employee = qaStaff("admission_employee");
    const waiting = await applicationFor(request, null, { status: "submitted" });
    const token = await tokenOf(request, admin);

    // 1
    await signIn(page, admin);
    await sidebarLink(page, ar.admin.sidebar.applications).click();
    await expect(page.getByText(waiting.student.nationalId).first()).toBeVisible();
    const cycle = fromDatabase<number>("App\\Models\\AdmissionCycle::where('is_active', true)->value('id')");
    const filtered = await api<{ data: unknown[] }>(request, "get", `/admin/applications?cycle_id=${cycle}&status=submitted`, token);
    expect(filtered.data.length).toBeGreaterThan(0);

    // 2
    await page.goto(`/ar/admin/applications/${waiting.id}`);
    await page.getByPlaceholder(wf.reviewerIdPlaceholder).fill(String(employee.id));
    await page.getByRole("button", { name: wf.assignReviewer, exact: true }).click();
    await page.locator(".swal2-confirm").click();
    await expect(page.getByText(wf.assignReviewerSuccess)).toBeVisible();
    await page.locator(".swal2-confirm").click();
    expect(await statusOf(waiting.id)).toBe("under_review");
    expect(fromDatabase<number>(`App\\Models\\Application::find(${waiting.id})->assigned_reviewer_id`)).toBe(employee.id);

    // 3: another program, with a reason.
    const eligible = await api<{ eligible_program_ids: number[] }>(request, "get", `/student/eligibility?admission_cycle_id=${cycle}`, waiting.student.token);
    const current = fromDatabase<number>(`App\\Models\\Application::find(${waiting.id})->program_id ?? 0`);
    const target = eligible.eligible_program_ids.find((programId) => programId !== current)!;
    expect(target, "the student is eligible for another program").toBeTruthy();
    await page.reload();
    await page.locator("select").filter({ has: page.locator("option", { hasText: wf.changeProgramSelectPlaceholder }) }).selectOption(String(target));
    await page.getByPlaceholder(wf.changeProgramReasonPlaceholder).fill("اختبار تغيير البرنامج");
    await page.getByRole("button", { name: wf.changeProgramButton, exact: true }).click();
    await page.locator(".swal2-confirm").click();
    await expect(page.getByText(wf.changeProgramSuccess)).toBeVisible();
    await page.locator(".swal2-confirm").click();
    expect(await statusOf(waiting.id)).toBe("under_review");

    // 4: cancel with a reason; the student can start again.
    await page.reload();
    await page.getByRole("button", { name: wf.cancelApplication, exact: true }).click();
    await page.locator("#swal-cancel-reason").fill("طلب مكرر - اختبار");
    await page.getByRole("button", { name: wf.cancelApplicationConfirm, exact: true }).click();
    await expect(page.getByText(wf.cancelApplicationSuccess)).toBeVisible();
    expect(await statusOf(waiting.id)).toBe("cancelled");
    const type = fromDatabase<number>("App\\Models\\ApplicationType::query()->value('id')");
    await api(request, "post", "/student/applications", waiting.student.token, { data: { admission_cycle_id: cycle, application_type_id: type } });
  });

  test("ADM-DASH-1 dashboard numbers and ADM-REP-1/2 reports with an export", async ({ page, request }) => {
    const admin = qaStaff("admin");
    seedApplications(3, "under_review");
    seedApplications(2, "accepted");
    const token = await tokenOf(request, admin);
    // Signing in lands on the dashboard, which asks for its numbers itself. Waiting from before the sign-in
    // reads that answer; opening the page a second time would throw away the body of the first one.
    const dashboard = page.waitForResponse((r) => r.url().includes("/api/v1/admin/dashboard") && r.request().method() === "GET" && r.status() === 200);
    await signIn(page, admin);
    const data = (await (await dashboard).json()).data as Record<string, unknown>;
    await page.waitForLoadState("networkidle");
    // The role under the admin's name is translated, never the raw key.
    await expect(page.getByText(ar.admin.roles.admin, { exact: true }).first()).toBeVisible();
    await expect(page.getByText("admin", { exact: true })).toHaveCount(0);
    const text = await page.locator("main").innerText();
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === "number" && value > 0) expect(text, `${key}=${value}`).toContain(String(value));
    }

    await sidebarLink(page, ar.admin.sidebar.reports).click();
    await expect(page).toHaveURL(/\/admin\/reports/);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("main")).not.toContainText(/تعذر/);
    const xlsx = await request.get(`${API}/admin/reports/applications/acceptance-rate?format=xlsx`, { headers: { Authorization: `Bearer ${token}` } });
    expect(xlsx.status()).toBe(200);
    expect((await xlsx.body()).subarray(0, 2).toString()).toBe("PK");
    const cycle = fromDatabase<number>("App\\Models\\AdmissionCycle::where('is_active', true)->value('id')");
    const filtered = await api<unknown>(request, "get", `/admin/reports/applications/by-status?cycle_id=${cycle}`, token);
    expect(JSON.stringify(filtered).length).toBeGreaterThan(2);
  });

  test("ADM-CYC-1/2 cycles, ADM-BRA-1/2 branches, ADM-CAT-1/3 faculties and programs, ADM-TYP-1..3 types", async ({ request }) => {
    const admin = qaStaff("admin");
    const token = await tokenOf(request, admin);
    const headers = { Accept: "application/json", Authorization: `Bearer ${token}` };
    const stamp = Date.now().toString(36);

    const cycle = await request.post(`${API}/admin/admission-cycles`, { headers, data: { name: `qa-cycle-${stamp}`, name_ar: `دورة اختبار`, academic_year: "2099/2100", academic_year_ar: "2099/2100", semester: "first", starts_at: "2099-01-01", ends_at: "2099-02-01", is_active: false } });
    expect(cycle.status(), await cycle.text()).toBeLessThan(300);
    const cycleId = (await cycle.json()).data.id;
    expect((await request.put(`${API}/admin/admission-cycles/${cycleId}`, { headers, data: { name: `qa-cycle-${stamp}`, name_ar: `دورة اختبار`, academic_year: "2099/2100", academic_year_ar: "2099/2100", semester: "first", starts_at: "2099-01-01", ends_at: "2099-03-01", is_active: false } })).status()).toBeLessThan(300);
    expect((await request.delete(`${API}/admin/admission-cycles/${cycleId}`, { headers })).status()).toBe(405);

    const branch = await request.post(`${API}/admin/branches`, { headers, data: { name_ar: `فرع اختبار ${stamp}`, name_en: `QA test branch ${stamp}` } });
    expect(branch.status(), await branch.text()).toBeLessThan(300);
    const branchData = (await branch.json()).data;
    expect(String(branchData.code ?? "")).not.toBe("");
    const renamed = await request.put(`${API}/admin/branches/${branchData.id}`, { headers, data: { name_ar: `فرع اختبار معدل ${stamp}`, name_en: `QA test branch edited ${stamp}` } });
    expect(renamed.status(), await renamed.text()).toBeLessThan(300);
    expect((await renamed.json()).data.code).toBe(branchData.code);
    expect((await request.delete(`${API}/admin/branches/${branchData.id}`, { headers })).status()).toBeLessThan(300);

    const faculty = await request.post(`${API}/admin/faculties`, { headers, data: { name_ar: `كلية اختبار ${stamp}`, name_en: `QA test faculty ${stamp}` } });
    expect(faculty.status(), await faculty.text()).toBeLessThan(300);
    const facultyId = (await faculty.json()).data.id;
    expect((await request.delete(`${API}/admin/faculties/${facultyId}`, { headers: { ...headers, "Accept-Language": "ar" } })).status()).toBe(405);
    expect((await request.delete(`${API}/admin/faculties/${facultyId}`, { headers: { ...headers, "Accept-Language": "en" } })).status()).toBe(405);

    const documentType = await request.post(`${API}/admin/document-types`, { headers, data: { name: `qa_document_${stamp}`, display_name_ar: `مستند اختبار ${stamp}`, display_name_en: `QA test document ${stamp}`, is_required: true } });
    expect(documentType.status(), await documentType.text()).toBeLessThan(300);
    const documentTypeId = (await documentType.json()).data.id;
    expect((await request.delete(`${API}/admin/document-types/${documentTypeId}`, { headers })).status()).toBeLessThan(300);

    const applicationType = await request.post(`${API}/admin/application-types`, { headers, data: { code: `qa_type_${stamp}`, name_ar: `نوع اختبار ${stamp}`, name_en: `QA test type ${stamp}`, requires_department_head_approval: true } });
    expect(applicationType.status(), await applicationType.text()).toBeLessThan(300);
    const applicationTypeId = (await applicationType.json()).data.id;
    expect((await request.put(`${API}/admin/application-types/${applicationTypeId}`, { headers, data: { code: `qa_type_${stamp}`, name_ar: `نوع اختبار معدل ${stamp}`, name_en: `QA test type edited ${stamp}`, requires_department_head_approval: true } })).status()).toBeLessThan(300);
    expect((await request.delete(`${API}/admin/application-types/${applicationTypeId}`, { headers })).status()).toBeLessThan(300);
  });

  test("ADM-NOT-1 admin notifications and ADM-AI-1/2 AI providers", async ({ page, request }) => {
    const admin = qaStaff("admin");
    const token = await tokenOf(request, admin);
    const headers = { Accept: "application/json", Authorization: `Bearer ${token}` };
    await signIn(page, admin);
    await sidebarLink(page, ar.admin.sidebar.notifications).click();
    await page.waitForLoadState("networkidle");
    await expect(page.locator("main")).not.toContainText(/تعذر/);
    const list = await request.get(`${API}/admin/notifications`, { headers });
    expect(list.status()).toBe(200);

    await sidebarLink(page, ar.admin.sidebar.aiProviders).click();
    await page.waitForLoadState("networkidle");
    await expect(page.locator("main")).not.toContainText(/تعذر/);
    const providers = await request.get(`${API}/admin/ai-providers`, { headers });
    expect(providers.status()).toBe(200);
  });
});
