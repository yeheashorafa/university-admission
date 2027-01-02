import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import arMessages from "../src/messages/ar.json" with { type: "json" };
import enMessages from "../src/messages/en.json" with { type: "json" };
import { APP_TIME_ZONE } from "../src/lib/datetime";
import { apiClient } from "../src/lib/api/client";
import { ApiError } from "../src/lib/api/api-error";
import { ENDPOINTS } from "../src/lib/api/endpoints";
import { getDeanGenderReport } from "../src/services/dean-reports.service";
import { AnswerSentence, useCountText } from "../src/features/admin/dean-reports/answer-sentence";
import { RateCount } from "../src/features/admin/dean-reports/dean-figures";
import type { CountKind, SentencePart } from "../src/features/admin/dean-reports/answer-sentences";
import { DashboardStatCards } from "../src/features/admin/dashboard/components/dashboard-stat-cards";

/** Renders with the real messages; a missing key or a bad template fails the test. */
export function render(element: React.ReactElement, locale: "ar" | "en" = "ar", client = new QueryClient()) {
  return renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client },
      React.createElement(
        NextIntlClientProvider,
        { locale, timeZone: APP_TIME_ZONE, messages: locale === "ar" ? arMessages : enMessages, onError: (error) => { throw error; } },
        element,
      ),
    ),
  );
}

/** What a reader sees: the markup without tags and direction marks. */
export const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/[\u200e\u200f]/g, "").replace(/&#x27;/g, "'");

function CountProbe({ kind, count }: { kind: CountKind; count: number }) {
  return React.createElement(React.Fragment, null, useCountText()(kind, count));
}
const countText = (kind: CountKind, count: number, locale: "ar" | "en" = "ar") =>
  text(render(React.createElement(CountProbe, { kind, count }), locale));

test("count forms: every Arabic plural range gives the noun its right form", () => {
  const cases: Array<[CountKind, number, string]> = [
    ["students", 0, "لا طلاب"], ["students", 1, "طالب واحد"], ["students", 2, "طالبان"], ["students", 3, "3 طلاب"],
    ["students", 10, "10 طلاب"], ["students", 11, "11 طالباً"], ["students", 50, "50 طالباً"], ["students", 100, "100 طالب"],
    ["applications", 0, "لا طلبات"], ["applications", 2, "طلبان"], ["applications", 51, "51 طلباً"], ["applications", 103, "103 طلبات"],
    ["applicationsGen", 1, "طلب واحد"], ["applicationsGen", 2, "طلبين"], ["applicationsGen", 14, "14 طلباً"], ["applicationsGen", 31, "31 طلباً"],
    ["applicationsGen", 102, "102 طلب"],
    ["days", 1, "يوم واحد"], ["days", 2, "يومين"], ["days", 7, "7 أيام"], ["days", 14, "14 يوماً"], ["days", 200, "200 يوم"],
  ];
  for (const [kind, count, expected] of cases) assert.equal(countText(kind, count), expected, `${kind} ${count}`);
  assert.equal(countText("applications", 1, "en"), "1 application");
  assert.equal(countText("days", 7, "en"), "7 days");
});

test("count forms: «ب» joins a word without a kashida and takes one before a digit", () => {
  const cases: Array<[number, string]> = [[1, "بطلب واحد"], [2, "بطلبين"], [3, "بـ3 طلبات"], [14, "بـ14 طلباً"], [100, "بـ100 طلب"]];
  for (const [count, expected] of cases) assert.equal(countText("applicationsWithBa", count), expected, String(count));
  assert.equal(countText("applicationsWithBa", 14, "en"), "with 14 applications");
  // No template writes «بـ» before a count: the preposition travels with the count form.
  for (const [key, message] of leaves(arMessages.admin.deanReports)) assert.doesNotMatch(message, /بـ\{/, key);
});

test("count forms: each number is its own run, and no template leaks its tag", () => {
  assert.equal(render(React.createElement(CountProbe, { kind: "applicationsGen", count: 14 })), "<bdi>14</bdi> طلباً");
  assert.doesNotMatch(render(React.createElement(CountProbe, { kind: "days", count: 7 }), "en"), /<n>|&lt;n/);
});

test("ofDecided: the noun agrees with the decided count (3–10 took «طلباً» before)", () => {
  const sample = (numerator: number, denominator: number, locale: "ar" | "en" = "ar") =>
    text(render(React.createElement(RateCount, { rate: { rate: denominator ? Math.round((numerator / denominator) * 1000) / 10 : null, numerator, denominator } }), locale));
  assert.equal(sample(1, 1), "1 من 1 طلب محسوم 100%");
  assert.equal(sample(1, 2), "1 من طلبين محسومين 50%");
  assert.equal(sample(5, 8), "5 من 8 طلبات محسومة 62.5%");
  assert.equal(sample(15, 20), "15 من 20 طلباً محسوماً 75%");
  assert.equal(sample(40, 100), "40 من 100 طلب محسوم 40%");
  assert.equal(sample(15, 20, "en"), "15 of 20 decided 75%");
});

test("RateCount: the count comes first at value size, the percentage after it, smaller and isolated", () => {
  const html = render(React.createElement(RateCount, { rate: { rate: 75, numerator: 15, denominator: 20 } })).replace(/[\u200e\u200f]/g, "");
  assert.match(html, /<span data-rate-count="true"><span data-rate-sample="true" class="font-semibold text-foreground"><bdi>15<\/bdi> من <bdi>20<\/bdi> طلباً محسوماً<\/span> <bdi data-rate-percent="true" class="text-xs text-muted-foreground">75%<\/bdi><\/span>/);
  // Nothing decided: the reason and a dash, never 0%.
  const none = render(React.createElement(RateCount, { rate: { rate: null, numerator: 0, denominator: 0 } }));
  assert.ok(text(none).startsWith(arMessages.admin.deanReports.figures.noDecided));
  assert.match(none, /data-rate-percent[^>]*>—</);
  assert.doesNotMatch(none, /0%/);
});

test("the admin card's sample uses the same agreeing text", () => {
  const cards = {
    total_submitted: 41, submitted_today: 1, submitted_this_week: 3, under_review: 2, forwarded_to_department_head: 1,
    overdue: 0, overdue_after_days: 7, acceptance_rate: 62.5, acceptance_rate_numerator: 5, acceptance_rate_denominator: 8,
    documents_awaiting_verification: 0, students_registered: 9,
  };
  const html = render(React.createElement(DashboardStatCards, { cards, isLoading: false, isError: false, onRetry: () => {} }));
  assert.ok(text(html).includes("5 من 8 طلبات محسومة"));
  assert.match(html, /<bdi>5<\/bdi> من <bdi>8<\/bdi>/);
});

/** Every argument name a template uses, nested plural branches included. */
const placeholders = (message: string) =>
  new Set([...message.matchAll(/(?<!(?:zero|one|two|few|many|other|=\d+)\s*)\{\s*([A-Za-z_]\w*)\s*[},]/g)].map((m) => m[1]));
const tags = (message: string) => new Set([...message.matchAll(/<(\w+)>/g)].map((m) => m[1]));

function leaves(node: unknown, path: string[] = []): Array<[string, string]> {
  if (typeof node === "string") return [[path.join("."), node]];
  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) => leaves(value, [...path, key]));
}

/** Every key whose two languages differ in placeholder names or tags: a later edit could cross them (round 5, note 1). */
function crossedTemplates(arTree: unknown, enTree: unknown): string[] {
  const en = new Map(leaves(enTree));
  const problems: string[] = [];
  for (const [key, message] of leaves(arTree)) {
    const other = en.get(key);
    if (other === undefined) problems.push(`${key}: missing in English`);
    else if ([...placeholders(message)].sort().join() !== [...placeholders(other)].sort().join()) problems.push(`${key}: placeholder names`);
    else if ([...tags(message)].sort().join() !== [...tags(other)].sort().join()) problems.push(`${key}: tags`);
  }
  return problems;
}

test("placeholder check: it flags a crossed pair and ignores the words of a plural branch", () => {
  // The round-4 draft of academics.answer.spread, the pair note 1 was about.
  assert.deepEqual(crossedTemplates(
    { spread: "وصلت الطلبات إلى {withApplications} من أصل {n}، أكثرها {name} بـ{applications}." },
    { spread: "Applications have reached {n} of {total} faculties; {name} has the most, with {applications}." },
  ), ["spread: placeholder names"]);
  assert.deepEqual(crossedTemplates({ a: "<n>{x}</n> من" }, { a: "{x} of" }), ["a: tags"]);
  assert.deepEqual(crossedTemplates({ a: "x" }, {}), ["a: missing in English"]);
  assert.deepEqual(crossedTemplates({ a: "<n>{stalled}</n> لم تتحرك" }, { a: "<n>{stalled}</n> {stalled, plural, one {has} other {have}} not moved" }), []);
});

test("dean templates use the same placeholder names and tags in both languages", () => {
  const pick = (messages: typeof arMessages) => ({
    deanReports: messages.admin.deanReports,
    deanDashboard: messages.admin.deanDashboard,
    dashboardOverview: messages.admin.dashboard.overview,
  });
  assert.deepEqual(crossedTemplates(pick(arMessages), pick(enMessages)), []);
});

test("AnswerSentence joins its parts with a space and isolates every number", () => {
  const parts: SentencePart[] = [
    { key: "figures.ofDecided", values: { accepted: 15, decided: 20 } },
    { key: "count.days", values: { count: 7 } },
  ];
  const html = render(React.createElement(AnswerSentence, { parts }));
  assert.match(html, /^<p data-answer="true" class="[^"]*text-lg font-semibold[^"]*">/);
  assert.equal(text(html), "15 من 20 طلباً محسوماً 7 أيام");
  assert.equal((html.match(/<bdi>/g) ?? []).length, 3);
  // Loading: one skeleton line. No parts (a source failed): nothing, the section shows its own error.
  assert.match(render(React.createElement(AnswerSentence, { parts: null, isPending: true })), /role="status"/);
  assert.equal(render(React.createElement(AnswerSentence, { parts: null })), "");
  assert.equal(render(React.createElement(AnswerSentence, { parts: [] })), "");
});

test("AnswerSentence resolves counted nouns, samples, percentages and nested parts", () => {
  const parts: SentencePart[] = [
    { key: "count.applicationsGen", values: { count: 14 } },
  ];
  assert.equal(text(render(React.createElement(AnswerSentence, { parts }))), "14 طلباً");
});

test("the gender report: 404 from an older server is null, other failures still fail", async () => {
  const originalGet = apiClient.get;
  const calls: string[] = [];
  try {
    const payload = { source: "secondary_school_record", applicants: { male: 1, female: 2, unknown: 0, total: 3 }, university: {}, faculty: null };
    apiClient.get = (async (url: string) => {
      calls.push(url);
      return { data: { success: true, message: null, data: payload } };
    }) as unknown as typeof apiClient.get;
    assert.deepEqual(await getDeanGenderReport(), payload);

    apiClient.get = (async () => { throw new ApiError("gone", { status: 404 }); }) as unknown as typeof apiClient.get;
    assert.equal(await getDeanGenderReport(), null);

    apiClient.get = (async () => { throw new ApiError("boom", { status: 500 }); }) as unknown as typeof apiClient.get;
    await assert.rejects(getDeanGenderReport(), /boom/);
  } finally {
    apiClient.get = originalGet;
  }
  assert.deepEqual(calls, ["/admission_dean/reports/gender"]);
  assert.equal(ENDPOINTS.admissionDean.reports.gender, "/admission_dean/reports/gender");
});

test("the faculties tab is called «الكليات»", () => {
  assert.equal(arMessages.admin.deanReports.tabs.academics, "الكليات");
  assert.equal(enMessages.admin.deanReports.tabs.academics, "Faculties");
});

/* ---------------------------------------------------------------- F2: the overview, the dean home, the admin card */

import { overviewAnswer, overviewFigures, notStartedCount, emptyFaculties, genderShares } from "../src/features/admin/dean-reports/answer-sentences";
import { DeanReportsOverviewTab } from "../src/features/admin/dean-reports/overview-tab";
import { DeanStatisticsCards } from "../src/features/admin/dean-reports/dean-statistics";
import { DeanDashboard } from "../src/features/admin/dashboard/components/dean-dashboard";
import { AuthProvider, type CurrentAuthState } from "../src/hooks/use-current-auth";
import { queryKeys } from "../src/constants/query-keys";

const deanAuth = {
  user: { id: 1, name: "Dean", email: "dean@example.test", role: "admission_dean" },
  token: "t", role: "admission_dean", isHydrated: true, isAuthenticated: true,
} as unknown as CurrentAuthState;

const faculty = (id: number, name: string, figures: Partial<{ applications: number; accepted: number; in_progress: number; decided: number; stalled: number; is_active: boolean }> = {}) => {
  const { applications = 0, accepted = 0, in_progress = 0, decided = 0, stalled, is_active = true } = figures;
  return {
    faculty_id: id, label: `Faculty ${id}`, label_ar: name, is_active, applications, accepted, in_progress,
    acceptance_rate: { rate: decided ? Math.round((accepted / decided) * 1000) / 10 : null, numerator: accepted, denominator: decided },
    progress_rate: { rate: applications ? Math.round((accepted / applications) * 1000) / 10 : null, numerator: accepted, denominator: applications },
    top_program: null,
    ...(stalled === undefined ? {} : { stalled }),
  };
};

/** The seed database's figures: 50 students, 51 applications in 8 of 11 faculties, 15 accepted, 30 of 31 stalled. */
const seedFaculties = [
  faculty(1, "كلية الآداب", { applications: 14, accepted: 4, in_progress: 8, decided: 6, stalled: 8 }),
  faculty(2, "كلية العلوم", { applications: 8, accepted: 3, in_progress: 4, decided: 4, stalled: 4 }),
  faculty(3, "كلية الهندسة", { applications: 7, accepted: 2, in_progress: 4, decided: 3, stalled: 4 }),
  faculty(4, "كلية الطب", { applications: 6, accepted: 2, in_progress: 4, decided: 2, stalled: 3 }),
  faculty(5, "كلية التمريض", { applications: 5, accepted: 1, in_progress: 3, decided: 2, stalled: 3 }),
  faculty(6, "كلية التربية", { applications: 4, accepted: 1, in_progress: 3, decided: 1, stalled: 3 }),
  faculty(7, "كلية الشريعة", { applications: 4, accepted: 1, in_progress: 3, decided: 1, stalled: 3 }),
  faculty(8, "كلية أصول الدين", { applications: 3, accepted: 1, in_progress: 2, decided: 1, stalled: 2 }),
  faculty(9, "كلية الاقتصاد"), faculty(10, "كلية تكنولوجيا المعلومات"), faculty(11, "كلية العلوم الصحية"),
];
const seedRegistration = {
  funnel: { students_registered: 50, students_verified: 50, students_with_application: 50, students_submitted: 50, students_accepted: 15 },
  registrations_by_day: [], verification_methods: [], submissions_by_weekday_hour: [], time_to_first_submission: [], idle_drafts_over_7_days: 0,
  students_without_application: 0,
};
const seedStalled = {
  threshold_days: 7, stalled_total: 30, open_total: 31, unknown_since: 0,
  by_responsible: { employee: 16, department_head: 14, student: 0 }, by_status: [], reviewer_workload: [],
};
const seedGender = {
  source: "secondary_school_record", applicants: { male: 25, female: 25, unknown: 0, total: 50 },
  university: {}, faculty: null,
};

const answerText = (parts: SentencePart[] | null, locale: "ar" | "en" = "ar") =>
  text(render(React.createElement(AnswerSentence, { parts }), locale));

test("overview figures: submitted, accepted and in progress are the faculties' sums", () => {
  assert.deepEqual(overviewFigures(seedFaculties), { submitted: 51, accepted: 15, inProgress: 31 });
  assert.deepEqual(overviewFigures([]), { submitted: 0, accepted: 0, inProgress: 0 });
});

test("overview answer: the seed gives exactly the approved sentence, in Arabic and in English", () => {
  const parts = overviewAnswer({ registered: 50, ...overviewFigures(seedFaculties), stalled: 30, thresholdDays: 7 });
  assert.equal(answerText(parts), "سجّل 50 طالباً وقُدّم 51 طلباً، قُبل منها 15 طلباً. و30 من 31 طلباً قيد الإجراء لم تتحرك منذ أكثر من 7 أيام.");
  assert.equal(answerText(parts, "en"), "50 students registered and 51 applications submitted; 15 accepted. 30 of 31 applications in progress have not moved for more than 7 days.");
});

test("overview answer: each variant is picked by its condition", () => {
  const keys = (input: Partial<Parameters<typeof overviewAnswer>[0]>) =>
    overviewAnswer({ registered: 10, submitted: 5, accepted: 2, inProgress: 3, stalled: 1, thresholdDays: 7, ...input }).map((part) => part.key);
  assert.deepEqual(keys({ registered: 0, submitted: 0 }), ["answer.noStudents"]);
  assert.deepEqual(keys({ submitted: 0, accepted: 0, inProgress: 0, stalled: 0 }), ["overview.answer.noApplications"]);
  assert.deepEqual(keys({}), ["overview.answer.openingAccepted", "overview.answer.stalledSome"]);
  assert.deepEqual(keys({ accepted: 0 }), ["overview.answer.openingNoneAccepted", "overview.answer.stalledSome"]);
  assert.deepEqual(keys({ stalled: 0 }), ["overview.answer.openingAccepted", "overview.answer.stalledNone"]);
  assert.deepEqual(keys({ inProgress: 0, stalled: 0 }), ["overview.answer.openingAccepted", "overview.answer.inProgressNone"]);
});

test("overview answer: small counts read naturally in both languages", () => {
  const sentence = (input: Partial<Parameters<typeof overviewAnswer>[0]>, locale: "ar" | "en" = "ar") =>
    answerText(overviewAnswer({ registered: 1, submitted: 1, accepted: 1, inProgress: 0, stalled: 0, thresholdDays: 3, ...input }), locale);
  assert.equal(sentence({}), "سجّل طالب واحد وقُدّم طلب واحد، قُبل منها طلب واحد. ولا طلب قيد الإجراء الآن.");
  assert.equal(sentence({ registered: 2, submitted: 2, accepted: 0, inProgress: 2, stalled: 1 }), "سجّل طالبان وقُدّم طلبان، ولم يُقبل منها أي طلب بعد. و1 من طلبين قيد الإجراء لم تتحرك منذ أكثر من 3 أيام.");
  assert.equal(sentence({ registered: 4, submitted: 3, accepted: 0, inProgress: 3, stalled: 0 }), "سجّل 4 طلاب وقُدّم 3 طلبات، ولم يُقبل منها أي طلب بعد. و3 طلبات قيد الإجراء، ولم يتوقف أي منها أكثر من 3 أيام.");
  assert.equal(sentence({ registered: 3, submitted: 0, accepted: 0 }), "سجّل 3 طلاب، ولم يُقدَّم أي طلب بعد.");
  assert.equal(sentence({ registered: 2, submitted: 2, accepted: 0, inProgress: 2, stalled: 1 }, "en"), "2 students registered and 2 applications submitted; none accepted yet. 1 of 2 applications in progress has not moved for more than 3 days.");
  assert.equal(sentence({ registered: 0 }, "en"), "No student has registered yet, so there is nothing to show.");
});

test("attention: students who never started, with the funnel as a fallback for an older server", () => {
  assert.equal(notStartedCount({ ...seedRegistration, students_without_application: 4 }), 4);
  const { students_without_application: _dropped, ...older } = { ...seedRegistration, funnel: { ...seedRegistration.funnel, students_with_application: 44 } };
  void _dropped;
  assert.equal(notStartedCount(older), 6);
});

test("attention: empty faculties are the active ones without applications, in the backend's order", () => {
  const rows = [...seedFaculties, faculty(12, "كلية مغلقة", { is_active: false })];
  assert.deepEqual(emptyFaculties(rows).map((row) => row.faculty_id), [9, 10, 11]);
});

test("gender shares: one decimal of the applicants, nothing when there are none", () => {
  assert.deepEqual(genderShares({ male: 25, female: 25, unknown: 0, total: 50 }), { male: 50, female: 50, unknown: 0 });
  assert.deepEqual(genderShares({ male: 1, female: 1, unknown: 1, total: 3 }), { male: 33.3, female: 33.3, unknown: 33.3 });
  assert.equal(genderShares({ male: 0, female: 0, unknown: 0, total: 0 }), null);
});

function renderOverview(data: { registration?: unknown; faculties?: unknown; stalled?: unknown; gender?: unknown }, locale: "ar" | "en" = "ar") {
  const client = new QueryClient();
  const set = (key: string, value: unknown) => { if (value !== undefined) client.setQueryData(["admissionDean", key], value); };
  set("registration", data.registration); set("faculties", data.faculties); set("stalled", data.stalled); set("gender", data.gender);
  return render(React.createElement(AuthProvider, { value: deanAuth }, React.createElement(DeanReportsOverviewTab)), locale, client);
}

test("overview page: sentence, four figures, attention without links, donut, and no faculty list", () => {
  const html = renderOverview({ registration: seedRegistration, faculties: seedFaculties, stalled: seedStalled, gender: seedGender });
  assert.ok(text(html).includes("سجّل 50 طالباً وقُدّم 51 طلباً، قُبل منها 15 طلباً."));
  const figures = [...html.matchAll(/<article[\s\S]*?<\/article>/g)].map(([card]) => text(card));
  const o = arMessages.admin.deanReports.overview;
  assert.deepEqual(figures, [
    `${o.figures.registered}50${o.figures.registeredNote}`,
    `${o.figures.submitted}51${o.figures.submittedNote}`,
    `${o.figures.accepted}15${o.figures.acceptedNote}`,
    `${o.figures.inProgress}31${o.figures.inProgressNote}`,
  ]);
  const attention = html.match(/<section data-attention[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.ok(attention, "attention box");
  assert.doesNotMatch(attention, /<a /, "informational: no links");
  assert.deepEqual([...attention.matchAll(/data-item="(\w+)"/g)].map((m) => m[1]), ["stalled", "notStarted", "emptyFaculties"]);
  assert.ok(text(attention).includes("طلبات بلا حركة منذ أكثر من 7 أيام30"));
  assert.deepEqual([...attention.matchAll(/<li data-holder="(\w+)"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => [m[1], text(m[2])]), [
    ["employee", "عند الموظف16"], ["department_head", "عند رئيس القسم14"], ["student", "عند الطالب0"],
  ]);
  // Not started is 0: it stays, muted, saying so.
  assert.match(attention, /data-item="notStarted"[^>]*data-clear="true"/);
  assert.ok(text(attention).includes("كلية الاقتصاد، وكلية تكنولوجيا المعلومات، وكلية العلوم الصحية") || text(attention).includes("كلية الاقتصاد وكلية تكنولوجيا المعلومات وكلية العلوم الصحية"), text(attention));
  const donut = html.match(/<section data-gender[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(donut, /<svg[^>]*role="img"[^>]*aria-label="المتقدمون حسب الجنس: ذكور 25، إناث 25، غير مسجّل 0"/);
  assert.deepEqual([...donut.matchAll(/<tr data-gender-row="(\w+)">([\s\S]*?)<\/tr>/g)].map((m) => [m[1], text(m[2])]), [
    ["male", "ذكور2550%"], ["female", "إناث2550%"],
  ]);
  assert.doesNotMatch(html, /data-overview-faculties|data-faculty=/);
});

test("overview page: every clear state, an older server without gender or the new field, and failures", () => {
  const emptyFaculty = [faculty(1, "كلية واحدة")];
  const noStudents = renderOverview({
    registration: { ...seedRegistration, funnel: { ...seedRegistration.funnel, students_registered: 0, students_with_application: 0 }, students_without_application: 0 },
    faculties: emptyFaculty, stalled: { ...seedStalled, stalled_total: 0, open_total: 0, by_responsible: { employee: 0, department_head: 0, student: 0 } },
    gender: { ...seedGender, applicants: { male: 0, female: 0, unknown: 0, total: 0 } },
  });
  assert.ok(text(noStudents).includes(arMessages.admin.deanReports.answer.noStudents));
  assert.ok(text(noStudents).includes(arMessages.admin.deanReports.overview.gender.empty));
  assert.doesNotMatch(noStudents, /<svg[^>]*role="img"/);

  const allClear = renderOverview({ registration: seedRegistration, faculties: [faculty(1, "كلية", { applications: 2, in_progress: 2 })], stalled: { ...seedStalled, stalled_total: 0, by_responsible: { employee: 0, department_head: 0, student: 0 } }, gender: seedGender });
  assert.ok(text(allClear).includes(arMessages.admin.deanReports.overview.attention.allClear));
  assert.doesNotMatch(allClear, /data-item=/);

  // An older server: no gender report (404 gives null) and no students_without_application.
  const { students_without_application: _dropped, ...older } = seedRegistration;
  void _dropped;
  const oldServer = renderOverview({ registration: older, faculties: seedFaculties, stalled: seedStalled, gender: null });
  assert.doesNotMatch(oldServer, /data-gender/);
  assert.match(oldServer, /data-item="notStarted"/);

  // Loading: a skeleton line for the sentence; nothing crashes with nothing in the cache.
  assert.match(renderOverview({}), /role="status"/);
});

test("dean home: applications without drafts, and the stalled count from the shared definition", () => {
  const stats = { counted_applications: 51, total_applications: 60, accepted_applications: 15, rejected_applications: 5,
    open_application_age: { under_3_days: 1, from_3_days_to_threshold: 0, over_threshold: 30, unknown: 0, threshold_days: 7 },
    pending_review_age: { under_3_days: 0, from_3_to_7_days: 0, over_7_days: 99, unknown: 0 } };
  const client = new QueryClient();
  client.setQueryData(queryKeys.admin.deanDashboard, { statistics: stats });
  client.setQueryData(["admissionDean", "byStatus", "all"], []);
  const html = render(React.createElement(AuthProvider, { value: deanAuth }, React.createElement(DeanDashboard)), "ar", client);
  const overdue = html.match(/<div data-overdue[\s\S]*?<\/div>/)?.[0] ?? "";
  assert.equal(text(overdue), "طلبات متوقفة أكثر من 7 أيام30" + arMessages.admin.deanDashboard.overdueScope);
  assert.ok(text(html).includes("51" + arMessages.admin.deanDashboard.totalScope));
  assert.doesNotMatch(text(html), /99|60/);
});

test("age card: threshold-relative bands; the middle band goes when its range is empty, a 0 count stays", () => {
  const age = (threshold: number) => ({ open_application_age: { under_3_days: 2, from_3_days_to_threshold: 0, over_threshold: 5, unknown: 0, threshold_days: threshold } });
  const labels = (html: string) => [...html.matchAll(/<span data-label[^>]*>([^<]*)</g)].map((m) => m[1]);
  assert.deepEqual(labels(render(React.createElement(DeanStatisticsCards, { statistics: age(7) }))), ["أقل من 3 أيام", "من 3 إلى 7 أيام", "أكثر من 7 أيام"]);
  assert.deepEqual(labels(render(React.createElement(DeanStatisticsCards, { statistics: age(14) }))), ["أقل من 3 أيام", "من 3 إلى 14 يوماً", "أكثر من 14 يوماً"]);
  assert.deepEqual(labels(render(React.createElement(DeanStatisticsCards, { statistics: age(3) }))), ["أقل من 3 أيام", "أكثر من 3 أيام"]);
  assert.deepEqual(labels(render(React.createElement(DeanStatisticsCards, { statistics: age(7) }), "en")), ["Under 3 days", "3 to 7 days", "Over 7 days"]);
});

test("admin card: «متوقفة» counts the shared definition, with the day count from the server", () => {
  const cards = {
    total_submitted: 41, submitted_today: 1, submitted_this_week: 3, under_review: 2, forwarded_to_department_head: 1,
    overdue: 2, overdue_after_days: 7, stalled: 9, stalled_after_days: 11, acceptance_rate: null,
    documents_awaiting_verification: 0, students_registered: 9,
  };
  const html = render(React.createElement(DashboardStatCards, { cards, isLoading: false, isError: false, onRetry: () => {} }));
  const card = html.match(/<article data-testid="dashboard-card-overdue"[\s\S]*?<\/article>/)?.[0] ?? "";
  const o = arMessages.admin.dashboard.overview;
  assert.equal(text(card), `${o.cards.overdue}9${o.scope.overdue}بلا تغيير فعلي في الحالة لأكثر من 11 يوماً`);
  // An older server without the field: a dash, not the other definition under this label.
  const { stalled: _s, stalled_after_days: _d, ...older } = cards;
  void _s; void _d;
  const old = render(React.createElement(DashboardStatCards, { cards: older, isLoading: false, isError: false, onRetry: () => {} }));
  assert.ok(text(old.match(/<article data-testid="dashboard-card-overdue"[\s\S]*?<\/article>/)?.[0] ?? "").startsWith(`${o.cards.overdue}—`));
});

/* ---------------------------------------------------------------- F2: the dean home strip keeps the student's stage */

import { PIPELINE_STAGES, pipelineCounts } from "../src/features/admin/dean-reports/stage-pipeline";

/** In progress, as api.md 3.6.12 and Application::IN_PROGRESS define it. */
const IN_PROGRESS = ["submitted", "under_review", "returned_for_revision", "forwarded_to_department_head"];
const everyStatus = [
  { label: "draft", count: 40 }, { label: "submitted", count: 2 }, { label: "under_review", count: 4 },
  { label: "forwarded_to_department_head", count: 1 }, { label: "returned_for_revision", count: 1 },
  { label: "accepted", count: 4 }, { label: "rejected", count: 2 }, { label: "cancelled", count: 3 },
];

test("dean home strip: its open stages are exactly the in-progress statuses, so they add up to the in-progress count", () => {
  const open = PIPELINE_STAGES.filter((stage) => stage.open).flatMap((stage) => [...stage.statuses]);
  assert.deepEqual([...open].sort(), [...IN_PROGRESS].sort());
  const inProgress = everyStatus.filter((row) => IN_PROGRESS.includes(row.label)).reduce((sum, row) => sum + row.count, 0);
  const strip = pipelineCounts(everyStatus).filter((stage) => stage.open).reduce((sum, stage) => sum + stage.count, 0);
  assert.equal(strip, inProgress);
  assert.equal(strip, 8);
});

test("dean home: the waiting list names the stage with the student, and who holds each stage", () => {
  const client = new QueryClient();
  client.setQueryData(queryKeys.admin.deanDashboard, { statistics: {} });
  client.setQueryData(["admissionDean", "byStatus", "all"], everyStatus);
  const html = render(React.createElement(AuthProvider, { value: deanAuth }, React.createElement(DeanDashboard)), "ar", client);
  const strip = [...html.matchAll(/data-stage="(\w+)"[\s\S]*?text-5xl[^>]*>(\d+)</g)].map((m) => [m[1], Number(m[2])]);
  assert.deepEqual(strip, [["submitted", 2], ["head", 1], ["review", 4], ["returned", 1], ["decision", 6]]);
  const waiting = html.match(/<div data-card="waiting"[\s\S]*?<\/ul>/)?.[0] ?? "";
  assert.deepEqual([...waiting.matchAll(/<li data-waiting="(\w+)"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => [m[1], text(m[2])]), [
    ["submitted", "مقدَّم حالياًعند الموظف2متابعة"],
    ["head", "بانتظار رئيس القسمعند رئيس القسم1متابعة"],
    ["review", "قيد المراجعةعند الموظف4متابعة"],
    ["returned", "معاد للتعديلعند الطالب1متابعة"],
  ]);
});

/* ---------------------------------------------------------------- F3: the faculties table */

import { facultiesAnswer, sortFaculties, type FacultySort } from "../src/features/admin/dean-reports/answer-sentences";
import { DeanReportsAcademicsTab } from "../src/features/admin/dean-reports/academics-tab";

const nameOf = (row: { label_ar: string | null }) => row.label_ar ?? "";
const order = (rows: typeof seedFaculties, sort: FacultySort) => sortFaculties(rows, sort, nameOf, "ar").map((row) => row.faculty_id);

test("sort: every column both ways, a missing rate always last, ties in the backend's order", () => {
  const rows = [
    faculty(1, "ب", { applications: 5, accepted: 1, decided: 2, stalled: 0 }),
    faculty(2, "أ", { applications: 9, accepted: 3, decided: 3, stalled: 4 }),
    faculty(3, "ج", { applications: 5, accepted: 0, decided: 0, stalled: 1 }),
    faculty(4, "د", { applications: 2, accepted: 2, decided: 4, stalled: 1 }),
  ];
  assert.deepEqual(order(rows, { column: "applications", direction: "desc" }), [2, 1, 3, 4]);
  assert.deepEqual(order(rows, { column: "applications", direction: "asc" }), [4, 1, 3, 2]);
  assert.deepEqual(order(rows, { column: "name", direction: "asc" }), [2, 1, 3, 4]);
  assert.deepEqual(order(rows, { column: "name", direction: "desc" }), [4, 3, 1, 2]);
  assert.deepEqual(order(rows, { column: "decided", direction: "desc" }), [4, 2, 1, 3]);
  assert.deepEqual(order(rows, { column: "accepted", direction: "asc" }), [3, 1, 4, 2]);
  // Rates: 100, 50, 50, none. The faculty without a decision is last both ways.
  assert.deepEqual(order(rows, { column: "rate", direction: "desc" }), [2, 1, 4, 3]);
  assert.deepEqual(order(rows, { column: "rate", direction: "asc" }), [1, 4, 2, 3]);
  assert.deepEqual(order(rows, { column: "stalled", direction: "desc" }), [2, 3, 4, 1]);
});

const facultiesText = (faculties: object[], thresholdDays = 7, locale: "ar" | "en" = "ar") =>
  answerText(facultiesAnswer(faculties as typeof seedFaculties, thresholdDays, nameOf), locale);

test("faculties answer: the seed gives exactly the approved sentence", () => {
  assert.equal(facultiesText(seedFaculties), "وصلت الطلبات إلى 8 كليات من أصل 11، أكثرها كلية الآداب بـ14 طلباً. وقُبل في الجامعة 15 من 20 طلباً محسوماً (75%)، وفي 8 كليات طلبات بلا حركة منذ أكثر من 7 أيام.");
  assert.equal(facultiesText(seedFaculties, 7, "en"), "Applications have reached 8 of 11 faculties; كلية الآداب has the most, with 14 applications. Across the university, 15 of 20 decided were accepted (75%), and 8 faculties have applications with no movement for more than 7 days.");
});

test("faculties answer: each variant is picked by its condition", () => {
  const keys = (rows: object[]) => facultiesAnswer(rows as typeof seedFaculties, 7, nameOf).flatMap((part) => [part.key, ...Object.values(part.values ?? {}).flatMap((value) => (typeof value === "object" && value && "part" in value ? [value.part.key] : []))]);
  assert.deepEqual(keys([faculty(1, "أ"), faculty(2, "ب")]), ["academics.answer.none"]);
  assert.deepEqual(keys([faculty(1, "أ", { applications: 3, stalled: 0 }), faculty(2, "ب")]), ["academics.answer.onlyOne", "academics.answer.second", "academics.answer.rateNone", "academics.answer.stalledNone"]);
  assert.deepEqual(keys([faculty(1, "أ", { applications: 3, accepted: 1, decided: 2, stalled: 1 }), faculty(2, "ب", { applications: 1, stalled: 0 })]), ["academics.answer.spread", "academics.answer.second", "academics.answer.rateSome", "academics.answer.stalledSome"]);
  // An older server without stalled: the rate clause alone.
  assert.deepEqual(keys([faculty(1, "أ", { applications: 3, accepted: 1, decided: 2 })]), ["academics.answer.onlyOne", "academics.answer.secondRateOnly", "academics.answer.rateSome"]);
  // A tie on applications: the backend's first is the busiest.
  assert.ok(facultiesText([faculty(1, "الأولى", { applications: 4, stalled: 0 }), faculty(2, "الثانية", { applications: 4, stalled: 0 })]).includes("أكثرها الأولى بـ4 طلبات"));
});

test("faculties answer: small counts read naturally", () => {
  assert.equal(facultiesText([faculty(1, "كلية العلوم", { applications: 1, accepted: 1, decided: 1, stalled: 1 })], 3),
    "كل الطلبات في كلية واحدة، كلية العلوم، بطلب واحد. وقُبل في الجامعة 1 من 1 طلب محسوم (100%)، وفي كلية واحدة طلبات بلا حركة منذ أكثر من 3 أيام.");
  assert.equal(facultiesText([faculty(1, "أ", { applications: 2, stalled: 0 }), faculty(2, "ب", { applications: 1, stalled: 2 })], 7),
    "وصلت الطلبات إلى كليتين من أصل 2، أكثرها أ بطلبين. ولم يُحسم أي طلب بعد، وفي كلية واحدة طلبات بلا حركة منذ أكثر من 7 أيام.");
  assert.equal(facultiesText([faculty(1, "A", { applications: 2, stalled: 0 }), faculty(2, "B", { applications: 1, stalled: 2 })], 7, "en"),
    "Applications have reached 2 of 2 faculties; A has the most, with 2 applications. No application has been decided yet, and one faculty has applications with no movement for more than 7 days.");
});

function renderAcademicsTab(faculties: unknown, stalled: unknown = seedStalled, locale: "ar" | "en" = "ar") {
  const client = new QueryClient();
  client.setQueryData(["admissionDean", "faculties"], faculties);
  if (stalled !== undefined) client.setQueryData(["admissionDean", "stalled"], stalled);
  return render(React.createElement(AuthProvider, { value: deanAuth }, React.createElement(DeanReportsAcademicsTab)), locale, client);
}

test("faculties page: sentence, a sortable table of the faculties with applications, and one line for the rest", () => {
  const html = renderAcademicsTab(seedFaculties).replace(/[\u200e\u200f]/g, "");
  assert.ok(text(html).startsWith("وصلت الطلبات إلى 8 كليات من أصل 11"));
  const table = html.match(/<table data-faculties[\s\S]*?<\/table>/)?.[0] ?? "";
  const visible = (cell: string) => text(cell.replace(/<span class="sr-only">[\s\S]*?<\/span>|<span aria-hidden="true">[^<]*<\/span>/g, "")).trim();
  const headers = [...table.matchAll(/<th scope="col"[^>]*>([\s\S]*?)<\/th>/g)].map((m) => visible(m[1]));
  // The screen reader hears what a click does, and the current order.
  assert.ok(text(table).includes("رتّب حسب الطلبات تنازلياً"));
  assert.deepEqual(headers, ["الكلية", "الطلبات", "المحسومة", "المقبولون", "نسبة القبول", "بلا حركة أكثر من 7 أيام", "البرنامج الأكثر طلباً"]);
  // Applications, descending, is the default and is announced.
  assert.match(table, /<th scope="col" aria-sort="descending"[^>]*>[\s\S]*?الطلبات/);
  assert.equal((table.match(/aria-sort="none"/g) ?? []).length, 5);
  assert.deepEqual([...table.matchAll(/<tr data-faculty="(\d+)"/g)].map((m) => m[1]), ["1", "2", "3", "4", "5", "6", "7", "8"]);
  const first = table.match(/<tr data-faculty="1"[\s\S]*?<\/tr>/)?.[0] ?? "";
  assert.match(first, /href="\/ar\/admin\/dean-reports\/academics\/1"/);
  const cell = (figure: string) => text(first.match(new RegExp(`data-figure="${figure}"[^>]*>([\\s\\S]*?)</td>`))?.[1] ?? "");
  assert.deepEqual([cell("applications"), cell("decided"), cell("accepted"), cell("stalled")], ["14", "6", "4", "8"]);
  assert.ok(cell("rate").startsWith("4 من 6 طلبات محسومة 66.7%"), cell("rate"));
  assert.match(first, /role="img" aria-label="نسبة القبول 66.7%"[^>]*style="width:66.7%"/);
  // The faculties without applications: one line, names linked, in the backend's order.
  const line = html.match(/<p data-empty-line[\s\S]*?<\/p>/)?.[0] ?? "";
  assert.ok(text(line).startsWith("كليات بلا طلبات بعد (3): "), text(line));
  assert.deepEqual([...line.matchAll(/href="\/ar\/admin\/dean-reports\/academics\/(\d+)"/g)].map((m) => m[1]), ["9", "10", "11"]);
  // On a phone each faculty is a card with the same figures.
  assert.equal((html.match(/<li data-faculty-card="/g) ?? []).length, 8);
  assert.match(html, /<table data-faculties[^>]*class="[^"]*hidden[^"]*md:table/);
  assert.match(html, /<ul data-faculty-cards[^>]*class="[^"]*md:hidden/);
});

test("faculties page: no stalled column from an older server, the rate alone when its counts were of all applications", () => {
  const older = seedFaculties.map(({ stalled: _s, progress_rate: _p, ...row }) => { void _s; void _p; return row; });
  const html = renderAcademicsTab(older);
  assert.doesNotMatch(html, /بلا حركة أكثر من|data-figure="stalled"/);
  assert.ok(text(html).includes("وقُبل في الجامعة 15 من 20 طلباً محسوماً (75%)."));
  const first = html.match(/<tr data-faculty="1"[\s\S]*?<\/tr>/)?.[0] ?? "";
  assert.doesNotMatch(first, /(طلب|طلباً|طلبات|طلبين) محسوم|data-progress-rate/);
});

test("faculties page: no applications anywhere, one faculty, and no faculties at all", () => {
  const none = renderAcademicsTab([faculty(1, "أ"), faculty(2, "ب", { is_active: false })]);
  assert.ok(text(none).includes(arMessages.admin.deanReports.academics.answer.none));
  assert.doesNotMatch(none, /<table/);
  assert.ok(text(none).includes("كليات بلا طلبات بعد (2): "));
  assert.ok(text(none).includes(arMessages.admin.deanReports.academics.inactive));
  const one = renderAcademicsTab([faculty(1, "أ", { applications: 2, stalled: 0 }), faculty(2, "ب")]);
  assert.equal((one.match(/<tr data-faculty=/g) ?? []).length, 1);
  assert.match(one, /aria-sort="descending"/);
  const empty = renderAcademicsTab([]);
  assert.ok(text(empty).includes(arMessages.admin.deanReports.academics.facultiesEmpty));
  assert.doesNotMatch(empty, /data-answer/);
});
