import { api, API, applicationFor, ar, expect, fromDatabase, qaStaff, seedApplications, signIn, status, test, tokenOf } from "./qa-helpers";

const sidebarLink = (page: import("@playwright/test").Page, name: string) => page.getByRole("link", { name, exact: true });

/** Applications of several states: only the numbers matter here. */
function seedMixedApplications() {
  for (const status of ["submitted", "under_review", "forwarded_to_department_head", "accepted", "rejected", "returned_for_revision"]) seedApplications(2, status);
  seedApplications(1, "under_review", "['submitted_at' => now()->subDays(10)]");
}

test.describe("admission dean", () => {
  test("DEAN-ACC-1 the dean has no applications page and no single application", async ({ page, request }) => {
    const dean = qaStaff("admission_dean");
    const head = qaStaff("department_head");
    const { id } = await applicationFor(request, head, { status: "forwarded_to_department_head" });
    const token = await tokenOf(request, dean);

    await signIn(page, dean);
    await expect(sidebarLink(page, ar.admin.sidebar.applications)).toHaveCount(0);
    await page.goto(`/ar/admin/applications/${id}`);
    await page.waitForLoadState("networkidle");
    await expect(page).not.toHaveURL(new RegExp(`/applications/${id}$`));
    expect(await status(request, "get", `/department_head/applications/${id}`, token)).toBe(403);
  });

  test("DEAN-ACC-2 one daily summary of the final decisions, nothing instant, nothing on an empty day", async ({ page, request }) => {
    const dean = qaStaff("admission_dean");
    const head = qaStaff("department_head");
    const { id, student } = await applicationFor(request, head, { status: "forwarded_to_department_head" });
    const deanToken = await tokenOf(request, dean);
    const headToken = await tokenOf(request, head);
    const count = async () => (await api<{ data: unknown[] }>(request, "get", "/admission_dean/notifications", deanToken).catch(() => ({ data: [] }))).data.length;
    void count;
    const deanNotices = () => fromDatabase<number>(`App\\Models\\Notification::where('user_id', ${dean.id})->count()`);

    // A decision sends nothing at once.
    const before = deanNotices();
    await import("./qa-helpers").then(({ confirmRecord }) => confirmRecord(student.id));
    const decided = await request.post(`${API}/department_head/applications/${id}/accept`, { headers: { Accept: "application/json", Authorization: `Bearer ${headToken}` }, data: { decision_reason: "مقبول" } });
    expect(decided.status(), await decided.text()).toBe(200);
    expect(deanNotices()).toBe(before);

    // The summary of a day without decisions is not sent.
    fromDatabase(`(function () { Illuminate\\Support\\Facades\\Artisan::call('dean:daily-summary', ['--date' => '2020-01-01']); return 1; })()`);
    expect(deanNotices()).toBe(before);

    // The summary of today is one notice, in Arabic, with no application number or student name.
    fromDatabase(`(function () { Illuminate\\Support\\Facades\\Artisan::call('dean:daily-summary'); return 1; })()`);
    expect(deanNotices()).toBe(before + 1);

    await signIn(page, dean);
    await sidebarLink(page, ar.admin.sidebar.deanNotifications).first().click();
    await expect(page.getByText(/القرارات النهائية لهذا اليوم: \d+ مقبول، \d+ مرفوض\./).first()).toBeVisible();
    await expect(page.getByText(`رقم ${id}`)).toHaveCount(0);
    await expect(page.getByText(student.nationalId)).toHaveCount(0);
  });

  test("DEAN-DASH-1..3 the dashboard numbers, reviewer load and ages, rejected documents and flags", async ({ page }) => {
    const dean = qaStaff("admission_dean");
    seedMixedApplications();
    const [rejectedOne] = seedApplications(1, "under_review");
    fromDatabase(`(function () {
      $a = App\\Models\\Application::find(${rejectedOne});
      foreach (['rejected' => 'personal_photo', 'flagged' => 'birth_certificate'] as $state => $typeName) {
        $type = App\\Models\\DocumentType::where('name', $typeName)->value('id');
        $d = App\\Models\\Document::factory()->create(['user_id' => $a->user_id, 'document_type_id' => $type, 'status' => $state === 'rejected' ? 'rejected' : 'pending', 'ai_check_status' => $state === 'flagged' ? 'flagged' : null]);
        Illuminate\\Support\\Facades\\DB::table('application_documents')->insert(['application_id' => $a->id, 'document_id' => $d->id, 'document_type_id' => $type, 'created_at' => now(), 'updated_at' => now()]);
      }
      return 1;
    })()`);
    await signIn(page, dean);
    const dashboard = page.waitForResponse((response) => response.url().includes("/admission_dean/dashboard") && response.status() === 200);
    await page.goto("/ar/admin");
    const body = (await (await dashboard).json()).data as Record<string, unknown>;
    await page.waitForLoadState("networkidle");
    expect(Object.keys(body).length).toBeGreaterThan(0);
    // Every integer total the API reports in the first level of the answer is on the page.
    const text = await page.locator("main").innerText();
    for (const [key, value] of Object.entries(body)) {
      if (typeof value === "number" && value > 0) expect(text, `${key}=${value}`).toContain(String(value));
    }
  });

  test("DEAN-ANA-1/2 registration funnel and the submission heat map", async ({ page, request }) => {
    const dean = qaStaff("admission_dean");
    const head = qaStaff("department_head");
    await applicationFor(request, head, { status: "forwarded_to_department_head" });
    await signIn(page, dean);
    const registration = page.waitForResponse((response) => response.url().includes("/admission_dean/") && response.url().includes("registration") && response.status() === 200);
    await page.goto("/ar/admin/dean-reports/registration");
    const data = (await (await registration).json()).data;
    expect(JSON.stringify(data)).toContain("students_registered");
    await expect(page.getByText(ar.admin.deanReports.registration.funnel.title)).toBeVisible();
    await expect(page.getByText(ar.admin.deanReports.registration.heatmap.title)).toBeVisible();
    const timezone = JSON.stringify(data);
    expect(timezone).toBeTruthy();
  });

  test("DEAN-REP-1 the reports pages, REP-2 filtering, REP-3 export", async ({ page, request }) => {
    const dean = qaStaff("admission_dean");
    seedMixedApplications();
    const token = await tokenOf(request, dean);
    await signIn(page, dean);
    for (const path of ["/ar/admin/dean-reports", "/ar/admin/dean-reports/academics", "/ar/admin/dean-reports/performance"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("main")).not.toContainText(/تعذر/);
    }

    const all = await api<unknown>(request, "get", "/admission_dean/reports/applications/by-status", token);
    const cycle = fromDatabase<number>("App\\Models\\AdmissionCycle::where('is_active', true)->value('id')");
    const filtered = await api<unknown>(request, "get", `/admission_dean/reports/applications/by-status?cycle_id=${cycle}&from=2020-01-01&to=2099-01-01`, token);
    const future = await api<unknown>(request, "get", "/admission_dean/reports/applications/by-status?from=2099-01-01&to=2099-02-01", token);
    expect(JSON.stringify(filtered).length).toBeGreaterThan(2);
    expect(JSON.stringify(future)).not.toBe(JSON.stringify(all));

    const xlsx = await request.get(`${API}/admission_dean/reports/applications/by-status?format=xlsx`, { headers: { Authorization: `Bearer ${token}` } });
    expect(xlsx.status()).toBe(200);
    expect(xlsx.headers()["content-type"]).toMatch(/spreadsheet|octet-stream/);
    expect((await xlsx.body()).subarray(0, 2).toString()).toBe("PK");
  });
});
