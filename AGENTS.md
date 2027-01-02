<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Arabic reading order

Arabic is the primary direction. Lay pages out for it first.

- A number, date, percentage, range or Latin value beside Arabic text is its own run: wrap it in `<bdi>` (or give it its own element). Two numbers side by side, or a number next to a separator (`·`, `|`, `-`, an arrow), swap places unless each is isolated.
- Do not force `dir="ltr"` on anything that can hold Arabic, a localized date or a mixed sentence. Reserve it for content that is Latin only (a URL, an email, a phone number, an English name). `tests/forced-direction.test.ts` fails on a new one outside a form field; if it is deliberate, list it there with the reason.
- A chart that runs left to right still has Arabic labels: isolate each label in `<bdi>`.
- Any new screen that shows numbers or dates beside Arabic text gets an on-screen order check in its browser scenario, in Arabic. A check for text presence cannot see a swapped order. Use `e2e/reading-order.ts`:
  - `expectReadingOrder(element, [first, second, ...])` checks where the parts of one line are drawn (pass `"ltr"` for a phone number or code);
  - `expectElementsInReadingOrder(parts)` checks sibling elements;
  - `DIGITS_THEN_WORD` covers "3 ديسمبر" and "5 أيام".

## Counts in prose (dean reports)

- A count inside an Arabic sentence needs the right plural. Use the `admin.deanReports.count.*` forms (`students`, `applications`, `applicationsGen` after «من», `applicationsWithBa` carrying its own «ب», `days` after «أكثر من»). «ب» joins a word with no kashida («بطلب واحد») and takes one only before a digit («بـ14 طلباً»), so a template never writes «بـ» before a count: the count form carries it. They are rendered with `useCountText()` from `dean-reports/answer-sentence.tsx`, never by gluing a number to a fixed noun.
- Every number in a template is wrapped in `<n>…</n>` (`<n>#</n>` inside a plural). The renderer turns it into a `<bdi>`, so each number is isolated without markup in the component.
- A template has the **same placeholder names, holding the same kind of value, in both languages**. If the two languages need different grammar for one count, pass the bare number and write each language's plural inside the template. `tests/dean-redesign.test.ts` fails when the two languages' names differ.
- An answer sentence is built by a pure function in `answer-sentences.ts`, which returns `{ key, values }` parts. The unit tests check the variant the function picks, and the page only renders the parts.
- A day count in a label comes from the server (`threshold_days`, `stalled_after_days`), rendered with `count.days`, never a literal 7. A band whose *range* is empty (the middle age band when the threshold is 3 days or less) is not drawn. A band whose *count* is 0 is drawn.

## Tests

- A test proves something only once it has been seen failing. Write it before the code, run it, and watch it fail for the reason it names. Then write the code and watch it pass.
- A test written after the code must be checked the same way: take its code out (revert or stash it), run the test, see it fail, then restore the code. A test that stays green without its code is not a test. Rewrite it.
- A guard over data (message parity, a route list) is proved by giving its checker a known-bad input and asserting that the checker flags it.
