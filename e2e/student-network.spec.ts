import en from "../src/messages/en.json";
import { API_URL } from "./env";
import { expect, login, registerStudent, test } from "./helpers";

const NETWORK_MESSAGE = {
  ar: "تعذّر الاتصال بالخادم. تحقق من اتصالك بالإنترنت.",
  en: en.auth.loginErrors.network,
};

for (const locale of ["ar", "en"] as const) {
  for (const path of ["documents", "applications"]) {
    test(`a lost connection on /${locale}/${path} is worded by the page`, async ({ page, request }) => {
      const student = await registerStudent(request);
      await login(page, student.email);
      await page.route(`${API_URL}/api/v1/student/**`, (route) => route.abort("internetdisconnected"));
      await page.goto(`/${locale}/${path}`);
      await expect(page.locator("body")).toContainText(NETWORK_MESSAGE[locale], { timeout: 20_000 });
      await expect(page.locator("body")).not.toContainText("Network Error");
    });
  }
}
