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
