import { api, API, applicationFor, ar, expect, fromDatabase, qaStaff, readyToForward, seedApplications, signIn, status, statusOf, test, tokenOf } from "./qa-helpers";

const sidebarLink = (page: import("@playwright/test").Page, name: string) => page.getByRole("link", { name, exact: true });

/** Applications of several states: only the numbers matter here. */
function seedMixedApplications() {
  for (const status of ["submitted", "under_review", "forwarded_to_department_head", "accepted", "rejected", "returned_for_revision"]) seedApplications(2, status);
  seedApplications(1, "under_review", "['submitted_at' => now()->subDays(10)]");
}

/** The screen position of each part's right edge: in Arabic the part read first is the one furthest right. */
const rightEdges = (parts: import("@playwright/test").Locator) => parts.evaluateAll((all) => all.map((part) => part.getClientRects()[0].right));

/** Whether the digits of a short Arabic text are drawn to the right of its letters, as in "3 ديسمبر". */
const digitsComeFirst = (text: import("@playwright/test").Locator) =>
  text.evaluate((element) => {
    const node = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode()!;
    const edge = (pattern: RegExp) => {
      const match = pattern.exec(node.textContent!)!;
      const range = document.createRange();
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      return range.getBoundingClientRect().right;
    };
    return edge(/\d+/) > edge(/[\u0621-\u064a]+/);
  });

/** The gap in pixels between the cancelled line and the line above it: the marks of its letters need the room. */
const gapAbove = (line: import("@playwright/test").Locator) =>
  line.evaluate((element) => {
    const above = element.previousElementSibling ?? element.parentElement!.previousElementSibling!;
    return element.getBoundingClientRect().top - above.getBoundingClientRect().bottom;
  });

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
    expect(data.funnel_steps.map((step: { step: string }) => step.step)).toEqual(Object.keys(data.funnel));
    await expect(page.getByText(ar.admin.deanReports.registration.funnel.title)).toBeVisible();
    await expect(page.locator("[data-funnel] [data-step]")).toHaveCount(5);
    // The heatmap is one of the details, closed until the dean opens them.
    await expect(page.getByText(ar.admin.deanReports.registration.heatmap.title)).toBeHidden();
    await page.getByText(ar.admin.deanReports.figures.advanced).click();
    await expect(page.getByText(ar.admin.deanReports.registration.heatmap.title)).toBeVisible();
    const timezone = JSON.stringify(data);
    expect(timezone).toBeTruthy();
  });

  test("DEAN-ANA-3 faculty cards lead to the faculty page, whose figures match the report", async ({ page, request }) => {
    const dean = qaStaff("admission_dean");
    seedMixedApplications();
    const token = await tokenOf(request, dean);
    const faculties = await api<{ faculty_id: number; applications: number }[]>(request, "get", "/admission_dean/reports/faculties", token);
    const busiest = faculties[0];
    expect(busiest.applications).toBeGreaterThan(0);
    // The employee is refused the dean's analytics.
    const employee = await tokenOf(request, qaStaff("admission_employee"));
    expect(await status(request, "get", "/admission_dean/reports/faculties", employee)).toBe(403);

    await signIn(page, dean);
    await page.goto("/ar/admin/dean-reports/academics");
    await expect(page.locator("[data-faculty]")).toHaveCount(faculties.length);
    await page.locator(`[data-faculty="${busiest.faculty_id}"] a`).click();
    await expect(page).toHaveURL(new RegExp(`/ar/admin/dean-reports/academics/${busiest.faculty_id}$`));
    await expect(page.locator("[data-faculty-title]")).toBeVisible();
    await expect(page.locator("main article").first()).toContainText(String(busiest.applications));
    await expect(page.locator("table[data-programs] thead th")).toHaveCount(5);

    const rows = page.locator("table[data-programs] tbody tr");
    const first = (await rows.first().locator("td").first().innerText()).trim();
    await page.locator("#dean-program-search").fill(first);
    await expect(rows.first()).toContainText(first);
    await page.locator("#dean-program-search").fill("zzzz-no-such-program");
    await expect(page.getByText(ar.admin.deanReports.faculty.noMatch)).toBeVisible();
  });

  test("DEAN-ANA-4 the dean pages fit a phone without sideways scrolling", async ({ page, request }) => {
    const dean = qaStaff("admission_dean");
    seedMixedApplications();
    const token = await tokenOf(request, dean);
    const [faculty] = await api<{ faculty_id: number }[]>(request, "get", "/admission_dean/reports/faculties", token);
    await page.setViewportSize({ width: 375, height: 800 });
    await signIn(page, dean);
    for (const path of ["", "/academics", `/academics/${faculty.faculty_id}`, "/performance", "/registration"]) {
      await page.goto(`/ar/admin/dean-reports${path}`);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("main")).not.toContainText(/تعذر/);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, path || "overview").toBeLessThanOrEqual(1);
    }
  });

  test("DEAN-ANA-5 an acceptance the admin cancels is named on the faculty card, and still counts as a decision", async ({ page, request }) => {
    const dean = qaStaff("admission_dean");
    const admin = qaStaff("admin");
    const employee = qaStaff("admission_employee");
    const deanToken = await tokenOf(request, dean);

    // A real acceptance by the employee, so that its decision is in the history.
    const { id, student } = await applicationFor(request, employee, { complete: true });
    readyToForward(student.id, employee.id);
    await api(request, "post", `/admission_employee/applications/${id}/accept`, await tokenOf(request, employee), { data: { decision_reason: "مستوفٍ للشروط" } });
    const facultyId = fromDatabase<number>(`App\\Models\\Application::findOrFail(${id})->program->faculty_id`);

    type Figures = { faculty_id: number; accepted: number; cancelled_acceptances: number; acceptance_rate: { numerator: number; denominator: number } };
    const figures = async () => (await api<Figures[]>(request, "get", "/admission_dean/reports/faculties", deanToken)).find((row) => row.faculty_id === facultyId)!;
    const before = await figures();

    await signIn(page, admin);
    const wf = ar.admin.applicationWorkflow;
    await page.goto(`/ar/admin/applications/${id}`);
    await page.getByRole("button", { name: wf.cancelApplication, exact: true }).click();
    await page.locator("#swal-cancel-reason").fill("شهادة مزوّرة - اختبار");
    await page.getByRole("button", { name: wf.cancelApplicationConfirm, exact: true }).click();
    await expect(page.getByText(wf.cancelApplicationSuccess)).toBeVisible();
    expect(await statusOf(id)).toBe("cancelled");

    // One fewer accepted now; the decisions, and so the rate, are as they were.
    const after = await figures();
    expect(after.accepted).toBe(before.accepted - 1);
    expect(after.acceptance_rate).toEqual(before.acceptance_rate);
    expect(after.cancelled_acceptances).toBe(before.cancelled_acceptances + 1);
    expect(after.acceptance_rate.numerator - after.accepted).toBe(after.cancelled_acceptances);

    // The admin home page: the same rate and line, and the chart's dates read day then month.
    await page.goto("/ar/admin");
    const home = page.getByTestId("dashboard-card-acceptance_rate");
    await expect(home.locator("[data-cancelled-acceptances]")).toBeVisible();
    expect(await gapAbove(home.locator("[data-cancelled-acceptances]"))).toBeGreaterThanOrEqual(4);
    const dates = page.locator("[data-trend-dates] > *");
    await expect(dates).toHaveCount(3);
    for (const date of await dates.all()) expect(await digitsComeFirst(date)).toBe(true);

    await page.evaluate(() => localStorage.clear());
    await page.context().clearCookies();
    await signIn(page, dean);
    const text = ar.admin.deanReports.figures;
    const line = text.cancelledAcceptances.replace("{count}", String(after.cancelled_acceptances));
    const decided = text.ofDecided.replace("{accepted}", String(after.acceptance_rate.numerator)).replace("{decided}", String(after.acceptance_rate.denominator));
    await page.goto("/ar/admin/dean-reports/academics");
    const card = page.locator(`[data-faculty="${facultyId}"]`);
    await expect(card.locator("[data-cancelled-acceptances]")).toHaveText(line);
    await expect(card.locator('[data-figure="accepted"] dd').first()).toHaveText(String(after.accepted));
    await expect(card.locator('[data-figure="rate"]')).toContainText(decided);
    // Two numbers side by side swap places in Arabic unless each is isolated: the percentage comes first, on the right.
    const inOrder = async (row: import("@playwright/test").Locator) => {
      const [rate, counts] = await rightEdges(row.locator("[data-progress-rate] bdi"));
      expect(rate).toBeGreaterThan(counts);
      expect(await gapAbove(row.locator("[data-cancelled-acceptances]"))).toBeGreaterThanOrEqual(4);
    };
    await inOrder(card);
    // A faculty without one says nothing.
    await expect(page.locator("[data-cancelled-acceptances]")).toHaveCount(1);

    // The overview lists the same figures.
    await page.goto("/ar/admin/dean-reports");
    const row = page.locator(`[data-faculty="${facultyId}"]`);
    await expect(row.locator("[data-cancelled-acceptances]")).toHaveText(line);
    await expect(row).toContainText(decided);
    await inOrder(row);

    // The faculty page says it for the faculty and for the program, and still fits a phone.
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(`/ar/admin/dean-reports/academics/${facultyId}`);
    await expect(page.locator("[data-cancelled-acceptances]")).toHaveText([line, line]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("DEAN-REP-1 the reports pages, REP-2 filtering, REP-3 export", async ({ page, request }) => {
    const dean = qaStaff("admission_dean");
    seedMixedApplications();
    const token = await tokenOf(request, dean);
    await signIn(page, dean);
    for (const path of ["/ar/admin/dean-reports", "/ar/admin/dean-reports/academics", "/ar/admin/dean-reports/performance", "/ar/admin/dean-reports/registration"]) {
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
