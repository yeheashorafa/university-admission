import { expect, test } from "./helpers";

test("an unknown path under /ar shows the Arabic not-found page, right to left", async ({ page }) => {
  const response = await page.goto("/ar/no-such-page-here");

  expect(response?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "الصفحة غير موجودة" })).toBeVisible();
  await expect(page.getByText("Page Not Found")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "العودة إلى الرئيسية" })).toHaveAttribute("href", "/ar");
});

test("an unknown path under /en still shows the English page", async ({ page }) => {
  await page.goto("/en/no-such-page-here");

  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { name: "Page Not Found" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to Home" })).toHaveAttribute("href", "/en");
});
