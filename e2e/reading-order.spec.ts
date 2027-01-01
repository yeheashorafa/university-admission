import { expect, test } from "./helpers";
import { expectReadingOrder } from "./reading-order";

// Pages with no scenario of their own whose numbers sit beside Arabic text.

test("RTL-1 the footer phone number reads left to right on an Arabic page", async ({ page }) => {
  await page.goto("/ar/login");
  const phone = page.locator("[data-footer-phone]");
  await expect(phone).toHaveText("+970 8 2860700");
  await expectReadingOrder(phone, ["+970", "8", "2860700"], "ltr");
});
