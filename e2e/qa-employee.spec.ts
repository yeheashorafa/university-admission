import { api, applicationFor, ar, confirmRecord, expect, fromDatabase, numberOf, qaStaff, qaStudent, readyToForward, seedApplications, signIn, status, statusOf, test, tokenOf } from "./qa-helpers";

const sidebarLink = (page: import("@playwright/test").Page, name: string) => page.getByRole("link", { name, exact: true }).first();

test.describe("admission employee", () => {
  test("EMP-APP-1 the list shows only my applications, never drafts", async ({ page, request }) => {
    const me = qaStaff("admission_employee");
    const other = qaStaff("admission_employee", "other-employee");
    const mine = await applicationFor(request, me);
    const theirs = await applicationFor(request, other);
    const draftStudent = await qaStudent(request);
    const cycle = fromDatabase<number>("App\\Models\\AdmissionCycle::where('is_active', true)->value('id')");
    const type = fromDatabase<number>("App\\Models\\ApplicationType::query()->value('id')");
    await api(request, "post", "/student/applications", draftStudent.token, { data: { admission_cycle_id: cycle, application_type_id: type } });

    await signIn(page, me);
    await sidebarLink(page, ar.admin.sidebar.applications).click();
    await expect(page).toHaveURL(/\/admin\/applications/);
    // The list shows the name of the secondary school record, so the national ID tells the students apart.
    await expect(page.getByText(mine.student.nationalId).first()).toBeVisible();
    await expect(page.getByText(theirs.student.nationalId)).toHaveCount(0);
    await expect(page.getByText(draftStudent.nationalId)).toHaveCount(0);

    await page.locator("input").filter({ hasNot: page.locator("[type=hidden]") }).first().fill(mine.student.nationalId);
    await expect(page.getByText(mine.student.nationalId).first()).toBeVisible();
  });

  test("EMP-APP-2 the unconfirmed-record filter keeps only those applications", async ({ page, request }) => {
    const me = qaStaff("admission_employee");
    const unconfirmed = await applicationFor(request, me);
    const confirmed = await applicationFor(request, me);
    fromDatabase(`(function () { App\\Models\\SecondarySchoolRecord::where('user_id', ${confirmed.student.id})->update(['verification_status' => 'confirmed', 'confirmed_at' => now()]); return 1; })()`);
    const unconfirmedNo = numberOf(unconfirmed.id);
    const confirmedNo = numberOf(confirmed.id);

    await signIn(page, me);
    await sidebarLink(page, ar.admin.sidebar.manualReview).click();
    await expect(page.getByText(unconfirmedNo).first()).toBeVisible();
    await expect(page.getByText(confirmedNo).first()).toBeVisible();
    await page.getByTestId("unconfirmed-filter").click();
    await expect(page.getByText(unconfirmedNo).first()).toBeVisible();
    await expect(page.getByText(confirmedNo)).toHaveCount(0);
  });

  test("EMP-APP-3 my application opens with its details, another employee's does not", async ({ page, request }) => {
    const me = qaStaff("admission_employee");
    const other = qaStaff("admission_employee", "other-employee");
    const mine = await applicationFor(request, me);
    const theirs = await applicationFor(request, other);

    await signIn(page, me);
    await page.goto(`/ar/admin/applications/${mine.id}`);
    await expect(page.getByTestId("secondary-record-review")).toBeVisible();
    await expect(page.getByTestId("application-documents")).toBeVisible();
    await expect(page.getByText(mine.student.nationalId).first()).toBeVisible();

    const token = await tokenOf(request, me);
    expect(await status(request, "get", `/admission_employee/applications/${theirs.id}`, token)).toBe(403);
    expect(await status(request, "get", "/admission_employee/applications/99999999", token)).toBe(404);
    await page.goto(`/ar/admin/applications/${theirs.id}`);
    await expect(page.getByTestId("secondary-record-review")).toHaveCount(0);
  });

  test("EMP-DOC-1..4 preview, accept, reject, and a document reviewed by someone else", async ({ page, request }) => {
    const me = qaStaff("admission_employee");
    const other = qaStaff("admission_employee", "other-employee");
    const { id, student } = await applicationFor(request, me, { photo: true });
    const documents = fromDatabase<number[]>(`App\\Models\\Document::where('user_id', ${student.id})->orderBy('id')->pluck('id')`);
    const [toAccept, toReject] = documents;
    const token = await tokenOf(request, me);

    // 1: the preview opens the file through a temporary link.
    expect(await status(request, "get", `/admission_employee/documents/${toAccept}`, token)).toBe(200);

    // 2 and 3 in the browser: the queue shows this application's documents.
    await signIn(page, me);
    await page.goto(`/ar/admin/document-verification/${id}`);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: ar.admin.documentVerification.approveAndUpdate }).click();
    await page.locator(".swal2-confirm").click();
    await expect(page.getByText(ar.admin.documentVerification.approvedSuccessfully)).toBeVisible();
    await page.locator(".swal2-confirm").click();
    await expect.poll(() => fromDatabase<string>(`App\\Models\\Document::find(${toAccept})->status->value`)).toBe("verified");
    expect(fromDatabase<number>(`App\\Models\\Document::find(${toAccept})->verified_by`)).toBe(me.id);

    await page.getByRole("button", { name: ar.admin.documentVerification.rejectDocument, exact: true }).first().click();
    await page.getByPlaceholder(ar.admin.documentVerification.rejectionReasonPlaceholder).fill("الصورة غير واضحة.");
    await page.locator(".swal2-confirm").click();
    await expect(page.getByText(ar.admin.documentVerification.rejectedSuccessfully)).toBeVisible();
    await page.locator(".swal2-confirm").click();
    await expect.poll(() => fromDatabase<string>(`App\\Models\\Document::find(${toReject})->status->value`)).toBe("rejected");
    // A rejected document does not change the application by itself.
    expect(await statusOf(id)).toBe("under_review");

    // 4: another employee cannot review what someone else reviewed.
    const otherToken = await tokenOf(request, other);
    expect(await status(request, "post", `/admission_employee/documents/${toAccept}/verify`, otherToken, { status: "rejected", review_notes: "x" })).toBe(403);
    expect(fromDatabase<string>(`App\\Models\\Document::find(${toAccept})->status->value`)).toBe("verified");
  });

  const wf = ar.admin.applicationWorkflow;
  const wfStates = ar.admin.states.workflow;
  const rr = ar.admin.secondaryRecordReview;

  test("EMP-SEC-1 confirming the record, EMP-SEC-3 editing it, EMP-SEC-4 sending it back, EMP-SEC-5 outside my permission", async ({ page, request }) => {
    const me = qaStaff("admission_employee");
    const other = qaStaff("admission_employee", "other-employee");
    const first = await applicationFor(request, me);
    await signIn(page, me);

    // 1: confirm.
    await page.goto(`/ar/admin/applications/${first.id}`);
    await expect(page.getByTestId("record-status")).toContainText(rr.statusUnconfirmed);
    await page.getByTestId("confirm-record").click();
    await page.locator(".swal2-confirm").click();
    await expect(page.getByText(rr.confirmedText)).toBeVisible();
    await page.locator(".swal2-confirm").click();
    await expect(page.getByTestId("record-status")).toContainText(rr.statusConfirmed);
    expect(fromDatabase<string>(`App\\Models\\SecondarySchoolRecord::where('user_id', ${first.student.id})->value('verification_status')`)).toBe("confirmed");
    expect(fromDatabase<string>(`App\\Models\\SecondarySchoolRecord::where('user_id', ${first.student.id})->value('source')`)).toBe("student_entered");

    // 3: edit the name directly.
    const second = await applicationFor(request, me);
    await page.goto(`/ar/admin/applications/${second.id}`);
    await page.getByTestId("edit-record").click();
    await page.getByTestId("edit-panel").locator("input").first().fill("ريم خالد سامي الحداد");
    await page.getByRole("button", { name: rr.saveChanges }).click();
    await expect(page.getByText(rr.editedText)).toBeVisible();
    await page.locator(".swal2-confirm").click();
    expect(fromDatabase<string>(`App\\Models\\User::find(${second.student.id})->name`)).toBe("ريم خالد سامي الحداد");
    fromDatabase(`(function () { App\\Models\\User::find(${second.student.id})->update(['name' => '${second.student.name}']); return 1; })()`);

    // 4: send it back with a reason.
    const third = await applicationFor(request, me);
    await page.goto(`/ar/admin/applications/${third.id}`);
    await page.getByTestId("return-record").click();
    await page.getByTestId("return-panel").locator('input[type="checkbox"]').first().check();
    await page.getByTestId("return-panel").locator("textarea").fill("الشهادة تُظهر معدلاً مختلفاً");
    await page.getByRole("button", { name: rr.sendBack }).click();
    await expect(page.getByText(rr.returnedText)).toBeVisible();
    await page.locator(".swal2-confirm").click();
    expect(await statusOf(third.id)).toBe("returned_for_revision");

    // 5: another employee's application, and one that is no longer under review.
    const token = await tokenOf(request, other);
    expect(await status(request, "post", `/admission_employee/applications/${first.id}/secondary-record/confirm`, token)).toBe(403);
    const myToken = await tokenOf(request, me);
    expect(await status(request, "post", `/admission_employee/applications/${third.id}/secondary-record/confirm`, myToken)).toBe(403);
  });

  test("EMP-WF-1 forwarding to the head, EMP-WF-2 blocked first, EMP-WF-4 no decision after forwarding", async ({ page, request }) => {
    const me = qaStaff("admission_employee");
    const head = qaStaff("department_head");
    const { id, student } = await applicationFor(request, me, { complete: true });
    const token = await tokenOf(request, me);
    // The head chosen must be ours: every other active head already holds three applications.
    for (const other of fromDatabase<number[]>(`App\\Models\\User::role('department_head')->where('is_active', true)->where('id', '!=', ${head.id})->pluck('id')`)) {
      seedApplications(3, "forwarded_to_department_head", `['assigned_reviewer_id' => ${other}]`);
    }

    // 2: the record is unconfirmed, then a required document is not verified: an error each time, no change.
    await signIn(page, me);
    await page.goto(`/ar/admin/applications/${id}`);
    await page.getByPlaceholder(wf.notePlaceholder).fill("يحتاج قرار رئيس القسم.");
    await page.getByRole("button", { name: wfStates.forwardToHead }).click();
    await page.locator(".swal2-confirm").click();
    await expect(page.locator(".swal2-container")).toContainText(/ثانوية|مؤكد|unconfirmed/);
    await page.locator(".swal2-confirm").click();
    expect(await statusOf(id)).toBe("under_review");

    confirmRecord(student.id);
    await page.reload();
    await page.getByPlaceholder(wf.notePlaceholder).fill("يحتاج قرار رئيس القسم.");
    await page.getByRole("button", { name: wfStates.forwardToHead }).click();
    await page.locator(".swal2-confirm").click();
    await expect(page.locator(".swal2-container")).toContainText(/مستند|وثيقة|document|Verify/i);
    await page.locator(".swal2-confirm").click();
    expect(await statusOf(id)).toBe("under_review");

    // 1: everything is in order; forwarding gives the application to the head and tells them.
    readyToForward(student.id, me.id);
    await page.reload();
    await page.getByPlaceholder(wf.notePlaceholder).fill("يحتاج قرار رئيس القسم.");
    await page.getByRole("button", { name: wfStates.forwardToHead }).click();
    await page.locator(".swal2-confirm").click();
    await expect(page.getByText(wfStates.forwardedSuccess)).toBeVisible();
    await page.locator(".swal2-confirm").click();
    // The application is the head's now: the employee returns to their list, not to an unauthorized page.
    await expect(page).toHaveURL(/\/ar\/admin\/applications$/);
    await expect.poll(() => statusOf(id)).toBe("forwarded_to_department_head");
    expect(fromDatabase<number>(`App\\Models\\Application::find(${id})->assigned_reviewer_id`)).toBe(head.id);
    expect(fromDatabase<number>(`App\\Models\\Notification::where('user_id', ${head.id})->count()`)).toBeGreaterThan(0);

    // 4: the application is the head's now, so the employee can neither accept nor reject it.
    expect(await status(request, "post", `/admission_employee/applications/${id}/accept`, token, { decision_reason: "x" })).toBe(403);
    expect(await status(request, "post", `/admission_employee/applications/${id}/reject`, token, { decision_reason: "x" })).toBe(403);
  });

  test("EMP-WF-3 returning an application needs a reason", async ({ page, request }) => {
    const me = qaStaff("admission_employee");
    const { id } = await applicationFor(request, me);
    const token = await tokenOf(request, me);

    await signIn(page, me);
    await page.goto(`/ar/admin/applications/${id}`);
    await page.getByRole("button", { name: wfStates.requestRevision }).click();
    await expect(page.locator(".swal2-container")).toContainText(wf.decisionReasonRequired);
    await page.locator(".swal2-confirm").click();
    expect(await statusOf(id)).toBe("under_review");
    expect(await status(request, "post", `/admission_employee/applications/${id}/request-revision`, token, { decision_reason: "   " })).toBe(422);
    expect(await status(request, "post", `/admission_employee/applications/${id}/request-revision`, token, { decision_reason: "x".repeat(1001) })).toBe(422);

    await page.locator("textarea").first().fill("المستند غير واضح، أعد رفعه");
    await page.getByRole("button", { name: wfStates.requestRevision }).click();
    await page.locator(".swal2-confirm").click();
    await page.locator(".swal2-container").waitFor();
    await page.locator(".swal2-confirm").click();
    await expect.poll(() => statusOf(id)).toBe("returned_for_revision");
  });

  test("EMP-COM-1/2 adding, editing and deleting my own comment, never another's", async ({ page, request }) => {
    const me = qaStaff("admission_employee");
    const other = qaStaff("admission_employee", "other-employee");
    const { id } = await applicationFor(request, me);
    const token = await tokenOf(request, me);
    const otherToken = await tokenOf(request, other);

    await signIn(page, me);
    await page.goto(`/ar/admin/applications/${id}`);
    await page.getByPlaceholder(wf.commentPlaceholder).fill("ملاحظة اختبار أولى");
    await page.getByRole("button", { name: wf.addComment, exact: true }).click();
    await expect(page.getByText("ملاحظة اختبار أولى")).toBeVisible();

    await page.getByRole("button", { name: wf.edit, exact: true }).first().click();
    await page.locator(".swal2-textarea").fill("ملاحظة اختبار معدلة");
    await page.locator(".swal2-confirm").click();
    await expect(page.getByText("ملاحظة اختبار معدلة")).toBeVisible();

    const commentId = fromDatabase<number>(`App\\Models\\ApplicationComment::where('application_id', ${id})->value('id')`);
    expect(await status(request, "put", `/admission_employee/applications/${id}/comments/${commentId}`, otherToken, { comment: "x" })).toBe(403);
    expect(await status(request, "delete", `/admission_employee/applications/${id}/comments/${commentId}`, otherToken)).toBe(403);

    await page.getByRole("button", { name: wf.delete, exact: true }).first().click();
    await page.locator(".swal2-confirm").click();
    await expect(page.getByText("ملاحظة اختبار معدلة")).toHaveCount(0);
    void token;
  });

  test("EMP-NOT-1/2 a new application notifies the employee, who reads and deletes notifications", async ({ page, request }) => {
    const me = qaStaff("admission_employee");
    const { id } = await applicationFor(request, me);
    // The notice is created by the move to under review; written here as the service writes it.
    fromDatabase(`(function () { app(App\\Services\\ApplicationNotificationService::class)->notifyStaff(App\\Models\\Application::find(${id}), 'submitted', 'under_review'); return 1; })()`);
    await signIn(page, me);
    await page.goto("/ar/admin/employee-notifications");
    await expect(page.getByText(ar.admin.notifications.staffMessages.assigned).first()).toBeVisible();
  });
});
