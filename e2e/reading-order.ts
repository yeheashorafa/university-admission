import type { Locator } from "@playwright/test";
import { expect } from "@playwright/test";

/**
 * On-screen reading order. Text can be present and still read wrong: beside Arabic, numbers, dates and
 * Latin runs can swap places. These helpers check where the parts are drawn, not only that they exist.
 *
 * Arabic reads right to left, so the part read first is the one whose right edge is furthest right.
 */

type Token = string | RegExp;

/** The screen box of each token inside the element's text, searched in order, each after the previous one. */
async function tokenBoxes(element: Locator, tokens: Token[]) {
  const sources = tokens.map((token) => (typeof token === "string" ? { text: token } : { source: token.source, flags: token.flags.replace("g", "") }));
  return element.evaluate((root, wanted) => {
    const nodes: Text[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    const full = nodes.map((node) => node.textContent ?? "").join("");
    const locate = (offset: number): [Text, number] => {
      let seen = 0;
      for (const node of nodes) {
        const length = node.textContent?.length ?? 0;
        if (offset <= seen + length) return [node, offset - seen];
        seen += length;
      }
      throw new Error(`offset ${offset} past the text`);
    };
    let from = 0;
    return wanted.map((token) => {
      let index: number;
      let length: number;
      if ("text" in token && token.text !== undefined) {
        index = full.indexOf(token.text, from);
        length = token.text.length;
      } else {
        const match = new RegExp(token.source!, token.flags).exec(full.slice(from));
        index = match ? from + match.index : -1;
        length = match ? match[0].length : 0;
      }
      if (index < 0) throw new Error(`"${"text" in token ? token.text : token.source}" not found after offset ${from} in "${full}"`);
      from = index + length;
      const range = document.createRange();
      range.setStart(...locate(index));
      range.setEnd(...locate(index + length));
      const box = range.getBoundingClientRect();
      return { left: box.left, right: box.right, top: box.top };
    });
  }, sources);
}

/**
 * Asserts that the tokens of the element's text are drawn in reading order: right to left for "rtl"
 * (Arabic, the default), left to right for "ltr" (a phone number, an email, a Latin code).
 * Tokens are found in the order given; use it on one line of text.
 *
 *   await expectReadingOrder(page.locator("[data-trend-dates] bdi").first(), [/\d+/, /[\u0621-\u064a]+/]);
 *   await expectReadingOrder(phone, ["+970", "8", "2860700"], "ltr");
 */
export async function expectReadingOrder(element: Locator, tokens: Token[], direction: "rtl" | "ltr" = "rtl") {
  const boxes = await tokenBoxes(element, tokens);
  for (let i = 1; i < boxes.length; i += 1) {
    const [before, after] = [boxes[i - 1], boxes[i]];
    const message = `"${String(tokens[i - 1])}" should be read before "${String(tokens[i])}" (${direction})`;
    if (direction === "rtl") expect(before.right, message).toBeGreaterThan(after.right);
    else expect(before.left, message).toBeLessThan(after.left);
  }
}

/**
 * Asserts that the matched elements are drawn in reading order, in DOM order: each one further left
 * than the one before it in Arabic.
 *
 *   await expectElementsInReadingOrder(card.locator("[data-progress-rate] bdi"));
 */
export async function expectElementsInReadingOrder(parts: Locator, direction: "rtl" | "ltr" = "rtl") {
  const boxes = await parts.evaluateAll((all) => all.map((part) => {
    const box = part.getClientRects()[0];
    return { left: box.left, right: box.right };
  }));
  expect(boxes.length, "at least two parts to order").toBeGreaterThan(1);
  for (let i = 1; i < boxes.length; i += 1) {
    if (direction === "rtl") expect(boxes[i - 1].right, `part ${i - 1} should be read before part ${i}`).toBeGreaterThan(boxes[i].right);
    else expect(boxes[i - 1].left, `part ${i - 1} should be read before part ${i}`).toBeLessThan(boxes[i].left);
  }
}

/** Digits then Arabic letters, as in "3 ديسمبر" or "5 أيام": the digits are read first, on the right. */
export const DIGITS_THEN_WORD: Token[] = [/\d+/, /[\u0621-\u064a]+/];
