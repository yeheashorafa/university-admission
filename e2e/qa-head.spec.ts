import { api, API, applicationFor, ar, confirmRecord, expect, fromDatabase, numberOf, qaStaff, readyToForward, seedApplications, signIn, status, statusOf, test, tokenOf } from "./qa-helpers";

const wfStates = ar.admin.states.workflow;
const sidebarLink = (page: import("@playwright/test").Page, name: string) => page.getByRole("link", { name, exact: true }).first();

test.describe("department head", () => {
  test("HEAD-APP-1 only the applications forwarded to me, HEAD-APP-2 their details and a document", async ({ page, request }) => {
    const me = qaStaff("department_head");
    const other = qaStaff("department_head", "other-head");
    const mine = await applicationFor(request, me, { status: "forwarded_to_department_head" });
    const theirs = await applicationFor(request, other, { status: "forwarded_to_department_head" });
    const notForwarded = await applicationFor(request, me, { status: "under_review" });
    const token = await tokenOf(request, me);

    await signIn(page, me);
    await sidebarLink(page, ar.admin.sidebar.applications).click();
    // The head's list shows the application number, not the student's name or ID.
    await expect(page.getByText(numberOf(mine.id)).first()).toBeVisible();
    await expect(page.getByText(numberOf(theirs.id))).toHaveCount(0);
    await expect(page.getByText(numberOf(notForwarded.id))).toHaveCount(0);

    await page.goto(`/ar/admin/applications/${mine.id}`);
    await expect(page.getByTestId("secondary-record-review")).toBeVisible();
    await expect(page.getByTestId("application-documents")).toBeVisible();
    // Preview a document: the link is temporary.
    const doc = fromDatabase<number>(`App\\Models\\Document::where('user_id', ${mine.student.id})->value('id')`);
    expect(await status(request, "get", `/admission_employee/documents/${doc}`, token)).toBe(200);
    expect(await status(request, "get", `/department_head/applications/${theirs.id}`, token)).toBe(403);
  });

  test("HEAD-DEC-1 accept, HEAD-DEC-3 the decision cannot be changed", async ({ page, request }) => {
    const me = qaStaff("department_head");
    const { id, student } = await applicationFor(request, me, { status: "forwarded_to_department_head" });
    confirmRecord(student.id);
    const token = await tokenOf(request, me);

    await signIn(page, me);
    await page.goto(`/ar/admin/applications/${id}`);
    await page.locator("textarea").first().fill("استوفى الشروط");
    await page.getByRole("button", { name: wfStates.acceptApplication, exact: true }).click();
    await page.locator(".swal2-confirm").click();
    await page.locator(".swal2-container").waitFor();
    await page.locator(".swal2-confirm").click();
    await expect.poll(() => statusOf(id)).toBe("accepted");
    expect(fromDatabase<string>(`App\\Models\\Application::find(${id})->decision_reason ?? ''`)).toContain("استوفى الشروط");
    await expect(page.getByRole("button", { name: wfStates.acceptApplication, exact: true })).toHaveCount(0);

    expect(await status(request, "post", `/department_head/applications/${id}/reject`, token, { decision_reason: "تغيير" })).toBe(403);
    expect(await status(request, "post", `/department_head/applications/${id}/accept`, token, { decision_reason: "مرة ثانية" })).toBe(403);
    expect(await statusOf(id)).toBe("accepted");
    // The student was told.
    expect(fromDatabase<number>(`App\\Models\\Notification::where('user_id', ${student.id})->count()`)).toBeGreaterThan(0);
  });

  test("HEAD-DEC-2 reject, and the student may apply again in the same cycle", async ({ page, request }) => {
    const me = qaStaff("department_head");
    const { id, student } = await applicationFor(request, me, { status: "forwarded_to_department_head" });
    confirmRecord(student.id);

    await signIn(page, me);
    await page.goto(`/ar/admin/applications/${id}`);
    await page.locator("textarea").first().fill("لا يستوفي الشروط");
    await page.getByRole("button", { name: wfStates.rejectApplication, exact: true }).click();
    await page.locator(".swal2-confirm").click();
    await page.locator(".swal2-container").waitFor();
    await page.locator(".swal2-confirm").click();
    await expect.poll(() => statusOf(id)).toBe("rejected");

    const cycle = fromDatabase<number>("App\\Models\\AdmissionCycle::where('is_active', true)->value('id')");
    const type = fromDatabase<number>("App\\Models\\ApplicationType::query()->value('id')");
    const again = await api<{ id: number }>(request, "post", "/student/applications", student.token, { data: { admission_cycle_id: cycle, application_type_id: type } });
    expect(again.id).not.toBe(id);
  });

  test("HEAD-DEC-4 deciding while the record is unconfirmed is refused, HEAD-DEC-5 no way to send it back", async ({ page, request }) => {
    const me = qaStaff("department_head");
    const { id } = await applicationFor(request, me, { status: "forwarded_to_department_head" });
    const token = await tokenOf(request, me);

    await signIn(page, me);
    await page.goto(`/ar/admin/applications/${id}`);
    await page.locator("textarea").first().fill("قرار تجريبي");
    await page.getByRole("button", { name: wfStates.acceptApplication, exact: true }).click();
    await page.locator(".swal2-confirm").click();
    await page.locator(".swal2-container").waitFor();
    await page.locator(".swal2-confirm").click();
    expect(await statusOf(id)).toBe("forwarded_to_department_head");
    const refused = await request.post(`${API}/department_head/applications/${id}/accept`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, data: { decision_reason: "قرار" } });
    expect(refused.status()).toBe(409);
    expect((await refused.json()).errors?.reason_code).toBe("secondary_record_unconfirmed");

    // 5: no return button for the head, and the API refuses.
    await expect(page.getByRole("button", { name: wfStates.requestRevision })).toHaveCount(0);
    expect(await status(request, "post", `/admission_employee/applications/${id}/request-revision`, token, { decision_reason: "أعد" })).toBe(403);
  });

  test("HEAD-DOC-2 a document nobody reviewed can be verified through the API", async ({ request }) => {
    const me = qaStaff("department_head");
    const { id, student } = await applicationFor(request, me, { status: "forwarded_to_department_head" });
    const token = await tokenOf(request, me);
    const doc = fromDatabase<number>(`App\\Models\\Document::where('user_id', ${student.id})->value('id')`);
    expect(await status(request, "post", `/admission_employee/documents/${doc}/verify`, token, { status: "verified" })).toBe(200);
    expect(fromDatabase<string>(`App\\Models\\Document::find(${doc})->status->value`)).toBe("verified");
    void id;
  });

  test("HEAD-NOT-1 a forwarded application and then a decision notify the head, HEAD-NOT-2 reading and deleting", async ({ page, request }) => {
    const employee = qaStaff("admission_employee");
    const me = qaStaff("department_head");
    const { id, student } = await applicationFor(request, employee, { complete: true });
    readyToForward(student.id, employee.id);
    // Only our head is active and least loaded for the forward: the others are loaded with one open application each.
    const others = fromDatabase<number[]>(`App\\Models\\User::role('department_head')->where('is_active', true)->where('id', '!=', ${me.id})->pluck('id')`);
    for (const head of others) seedApplications(3, "forwarded_to_department_head", `['assigned_reviewer_id' => ${head}]`);
    const employeeToken = await tokenOf(request, employee);
    const forwarded = await request.post(`${API}/admission_employee/applications/${id}/forward`, { headers: { Accept: "application/json", Authorization: `Bearer ${employeeToken}` }, data: { decision_reason: "يحتاج قرار رئيس القسم." } });
    expect(forwarded.status(), await forwarded.text()).toBe(200);
    expect(fromDatabase<number>(`App\\Models\\Application::find(${id})->assigned_reviewer_id`)).toBe(me.id);

    await signIn(page, me);
    await page.goto("/ar/admin/head-notifications");
    await expect(page.getByText("حُوِّل إليك طلب جديد للمراجعة.").first()).toBeVisible();
    // The forwarded state names the department head, not a faculty's.
    await page.goto(`/ar/admin/applications/${id}`);
    await expect(page.getByText("محال إلى رئيس القسم").first()).toBeVisible();
    await expect(page.getByText("محال إلى رئيس الكلية")).toHaveCount(0);

    const token = await tokenOf(request, me);
    // The decision notifies the head too.
    const before = fromDatabase<number>(`App\\Models\\Notification::where('user_id', ${me.id})->count()`);
    const decided = await request.post(`${API}/department_head/applications/${id}/accept`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, data: { decision_reason: "مقبول" } });
    expect(decided.status(), await decided.text()).toBe(200);
    expect(fromDatabase<number>(`App\\Models\\Notification::where('user_id', ${me.id})->count()`)).toBeGreaterThan(before);
    const list = await api<{ data: { id: string }[] }>(request, "get", "/department_head/notifications", token);
    expect(list.data.length).toBeGreaterThan(0);
    const first = list.data[0].id;
    expect(await status(request, "patch", `/department_head/notifications/${first}/read`, token)).toBeLessThan(300);
    expect(await status(request, "delete", `/department_head/notifications/${first}`, token)).toBeLessThan(300);
  });
});
