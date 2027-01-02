# Change history, 2027-01 (frontend)

Dated 2027-01-02. The finished phase reports, folded into one file. Each report is kept whole: its decisions, findings and commit hashes are as written at the time. Where a report says "not merged, not pushed", that was true when it was written; the status line above each section gives where it landed.

| Date | Report | Branch | Merged into `main` |
|---|---|---|---|
| 2027-01-01 | RTL pass | `fix/rtl-order` | `7d8c30a` |

The backend's reports for the same weeks (phase 1, dean acceptance rate, dean figures and wording) are in the backend's `docs/change-history-2027-01.md`. The rate-column screenshots stay in `docs/screenshots/rate-columns/`.


---

## RTL pass — report

> **Status (2027-01-02):** merged into `main` at `7d8c30a` (2027-01-01) and pushed. Original file: `rtl-pass-report.md`, removed in the commit that created this history; `git show <that commit>^:docs/rtl-pass-report.md` restores it.

Branch `fix/rtl-order` (frontend only; nothing in the backend was a cause). Not merged, not pushed.

### 1. Candidate list, ranked

A static sweep of `src/` for forced directions, composed dates and numbers, numbers beside Arabic and separators, then charts. Ranked by how likely each one was to be visibly wrong.

| # | Candidate | Why it was suspect | Outcome |
|---|---|---|---|
| 1 | `features/admin/applications/components/application-workflow-timeline.tsx:102` | An Arabic date and time under `dir="ltr"` | **Fault** (reversed), but the component is mounted nowhere |
| 2 | `components/layouts/portal-footer.tsx` phone `+970 8 2860700` | A Latin number with spaces and a leading `+` in an RTL paragraph | **Fault**: showed `2860700 8 970+` |
| 3 | `features/admin/dashboard/components/submissions-trend-chart.tsx` (`dir="ltr"` chart) | Arabic labels inside a forced LTR block | OK: dates already in `<bdi>` (earlier fix), header labels resolve right to left by themselves |
| 4 | `features/admin/dean-reports/dean-figures.tsx` rate and counts | Two numbers side by side | OK (fixed earlier today, still checked by DEAN-ANA-5) |
| 5 | `features/admin/reports/components/acceptance-rate-tile.tsx` `50% · cycle · faculty`, snapshot `from … to …` | Percentage then `·`-joined labels; ISO dates | OK on screen |
| 6 | `features/status/page.tsx` student timeline, `toLocaleString(locale)` | Localized date with `/` separators | OK: ICU puts RLM marks after each number, so it reads day/month/year |
| 7 | `features/applications/page.tsx` `التاريخ: {date}` and `{average}%` | Date and percentage inside Arabic | OK (same RLM form) |
| 8 | `lib/utils/application-formatters.ts` `formatDateTime` (`ar-EG-u-nu-latn`) used in 10 admin places | Localized date with time | OK wherever it is in an RTL context; only #1 forced it LTR |
| 9 | `features/admin/dean-reports/registration-svg-charts.tsx` heat map | SVG text and hour axis | OK: hours deliberately run right to left, day names anchored right |
| 10 | `dashboard/components/status-donut-chart.tsx`, `faculty-bars-chart.tsx`, `dean-reports/outcome-bar.tsx`, `time-in-status-chart.tsx` | Count and percent side by side | OK: each number is its own flex item |
| 11 | `features/admin/programs/components/admin-programs-table-row.tsx` `{degree} · {duration}`, `application-details/page.tsx` `{program} · {faculty}`, `application-employee-actions.tsx` `{name} · {date}` | `·`-joined values | OK on screen (Arabic first, the separator between Arabic runs) |
| 12 | Messages with a placeholder beside a bracket or `%` (`{name} ({count})`, `{rate}%`, `({id})`, `أدنى معدل: 75%`) | Number beside a bracket or percent | OK: a single number per run resolves correctly |
| 13 | `dir="ltr"` on form fields (English name, seat number, URL, birth date inputs) | Forced direction | Deliberate: Latin data |
| 14 | `verify-otp-form.tsx` email or phone, code boxes, countdown; `program-content-sections.tsx` English content | Forced direction on display elements | Deliberate: Latin-only content |

### 2. Pages looked at, in Arabic

Every route below was loaded in Arabic at **1440** and **375** pixels with every `<details>` opened, and two automatic checks ran on each: sideways scroll (`scrollWidth > clientWidth`) and any element whose computed direction is LTR while its own text holds Arabic next to digits. **No page scrolled sideways at either width.** The LTR check flagged only the trend chart's header on the admin home page, which reads correctly (see #3).

Screenshots read one by one (order, overlap, cut-off), at 1440 unless noted:

- Admin: `/ar/admin` (1440 and 375), `/ar/admin/applications/{id}`, `/ar/admin/reports`, `/ar/admin/users`
- Dean: `/ar/admin/dean-reports`, `…/academics`, `…/academics/{faculty}` (375), `…/performance` (with details open), `…/registration` (with details open)
- Employee: `/ar/admin/manual-review`
- Student: `/ar/status/{id}`, `/ar/dashboard`, `/ar/applications` (375)
- Public: `/ar/programs/{id}`

Loaded at both widths and covered only by the two automatic checks (screenshots taken, not read one by one):

- Admin: `/ar/admin/applications`, `admission-cycles`, `programs`, `faculties`, `notifications`, `secondary-school-records`, `application-types`, `document-types`, `ai-providers`, `branches` (`document-verification/{id}` redirects the admin home)
- Dean: `/ar/admin` (dean home), `/ar/admin/reports`, `dean-notifications`
- Employee: `/ar/admin`, `employee-notifications`, `document-verification`, `applications/{id}`
- Head: `/ar/admin`, `head-notifications`, `applications/{id}`
- Student: `/ar/applications/{id}/status`, `notifications`, `profile`, `documents`
- Public: `/ar`, `/ar/programs`, `/ar/faculties`

### 3. Faults, before and after

| Fault | Before | After | On-screen check |
|---|---|---|---|
| Footer phone, shared `PortalFooter` (landing, login, register, programs, program page, every student page, not-found, unauthorized) | `2860700 8 970+`: groups reversed, plus sign at the end | `+970 8 2860700` (`dir="ltr"` on the number only) | `RTL-1` in `e2e/reading-order.spec.ts`; confirmed to fail against the old footer |
| Admin workflow timeline date (`application-workflow-timeline.tsx:102`) | `dir="ltr"` on an Arabic date: reads time first and year before day | `<bdi>` in the page direction | None possible: no page mounts the component. `tests/forced-direction.test.ts` fails if the forced direction comes back (confirmed by putting it back) |
| Label `محال إلى رئيس الكلية` (two message keys) | claims the head belongs to a faculty | `محال إلى رئيس القسم`; English `Forwarded to Faculty Head` → `Forwarded to Department Head` (also in `status-adapter.ts`) | `HEAD-NOT-1` reads it on the application page |
| Admin role under the admin's name | raw `admin` (no `admin.roles.admin` key) | `مدير النظام` / `System Administrator`. Shared key: covers the sidebar, the users table, recent activity and the dean statistics | `ADM-DASH-1` |

About the admin label: no role label for the admin existed, but the app already calls the admin `مدير النظام` in two sentences (`auth.studentRegisterNote`, `adminActionsDescription`), so that wording was used; it is also the fallback you named.

### 4. Made permanent

- `e2e/reading-order.ts`: `expectReadingOrder(element, tokens, direction?)`, `expectElementsInReadingOrder(parts, direction?)` and `DIGITS_THEN_WORD`. The dean spec's own copies (DEAN-ANA-5) now use it. Adding a check to a page is one line.
- `AGENTS.md`: a short "Arabic reading order" section.
- **Guard — verdict: worth it, in a narrow form.** `tests/forced-direction.test.ts` (part of `npm test`) scans `src/` for `dir="ltr"`, a forced `direction` and `unicode-bidi`. Form fields are exempt, since a Latin input is always deliberate; that is what keeps it quiet. The ten deliberate display cases are listed per file with a count and a reason, so moving lines never breaks it and only a new forced direction does. A second test fails when the list goes stale. Today it passes with no noise.

### 5. Checks

All run on the final branch state:

- Unit (`npm test`): **330 passed** (the 328 before plus the 2 guard tests). `tsc --noEmit` and ESLint on the changed files are clean.
- Browser (Playwright, in six chunks under the 10-minute cap): **132 passed** (the 131 before plus RTL-1). One test, `student-reselect › the wizard takes the same file twice in a row`, failed once (the wizard's next button stayed disabled) and passed when re-run; this pass touches nothing in the wizard. Treat it as flaky.
- Backend, unchanged: Pint **passed**, PHPStan (`vendor/bin/phpstan`) **0 errors**. The backend PHPUnit suite was not run, since no backend file changed.

### 6. Seen, deliberately left alone

- The **admin workflow timeline component is dead code**: nothing imports `ApplicationWorkflowTimeline`. Delete it or mount it; either way is outside this pass.
- **Other "faculty head" wording** that makes the same claim as the approved label, not changed because it was not approved: `admin.roles.department_head` `رئيس الكلية` / `Faculty Head` (the role under a head's name and in the users table), `admin.applicationWorkflow.actors.department_head`, `headApprove` `اعتماد رئيس الكلية`, `headReject`, the forwarded description `تم تحويل الطلب إلى رئيس الكلية الأكاديمي للبت فيه.` / `…academic faculty head.`, the status tile `لدى رئيس الكلية` on the admin home, the sidebar label `لوحة رئيس الكلية` in `role-navigation.ts`, the users filter label `Faculty Head`, and sample data in `applications-workflow.data.ts`. The dean pages already say `رئيس القسم`.
- **Role label consistency**: apart from these, the role labels agree (`طالب`, `موظف قبول وتدقيق`, `عميد القبول والتسجيل`, now `مدير النظام`). The student-side status label for the forwarded state is a third wording, `محال للقسم الأكاديمي` (`status-adapter.ts` `labelAr`, shown on the student dashboard and applications list).
- **Cut-off tables (layout, not direction)**: on `/ar/admin/reports` the "الطلبات حسب البرنامج" table (`min-w-[620px]`) sits in a half-width card at 1440 and its percentage column is hidden until you scroll the table. At 375 the program table on `/ar/admin/dean-reports/academics/{faculty}` clips its rate column the same way. Both scroll inside their card; the page itself never scrolls sideways.
- Student dashboard greeting `مرحبًا بعودتك, ريم حداد` uses a Latin comma `,` rather than `،`.
- On the admin reports tile the rate showed `غير متوفرة` while the admin home showed 50% for the same data (the seeded rows have no decision dates). Probably expected (the tile counts decisions within the period), not investigated.
- The dean funnel can exceed 100% (`300% من 1`) when accepted applications outnumber submissions in the seeded data. Data artefact of the tour's seeding, not investigated.
- The backend root holds a directory named `phpstan.phar`; `vendor/bin/phpstan` is the real tool.

### 7. Still unchecked

- The screenshots listed in section 2 as covered only by the automatic checks were not read one by one.
- Not loaded at all: the application wizard (`/ar/application`, `/ar/applications/new`), `/ar/application/submitted`, social research pages, the auth pages other than login (register, verify-otp, verify-email, forgot and reset password), `/ar/admin/programs/create` and `…/edit`, `/ar/admin/head-notifications` in a state with items, and every modal (user form, program form, confirmation dialogs).
- The English locale was not reviewed (out of scope: Arabic first).
- Tooltips (`<title>` in the charts) were not reviewed on hover.

### Merge and push

- Merge: `fix/rtl-order` into `main` with `--no-ff`, as merge commit `7d8c30a`, with no conflicts. Before the merge `main` was `7933ae9`, the same as `origin/main`. The backend was clean and unchanged (`4da0d0e`, the same as its `origin/main`) and is not part of this merge.
- Checks on `main` after the merge: 330 unit tests passed, and `tsc --noEmit`, ESLint and the production build (`npm run build`) passed.
- The browser suite was not rerun on `main`, because the merge adds nothing beyond the branch, where 132 passed.
- Still unexplained: `student-reselect › the wizard takes the same file twice in a row` failed once on the branch (the next button stayed disabled) and passed on re-run. Treat it as flaky until someone finds the cause.
- Push: `main` was pushed to origin with a normal push (not forced), moving it from `7933ae9` to `d30ca83`. `main` and `origin/main` matched afterwards. No branches or tags were pushed.
