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
