import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const approved = {
  ar: "أوافق على إرسال المستندات التي أرفعها، وصورتي الشخصية، إلى مزوّد ذكاء اصطناعي خارجي لأغراض التحقق من صحتها فقط. يمكنني سحب هذه الموافقة في أي وقت، وعندها تُراجَع مستنداتي يدوياً.",
  en: "I agree to sending the documents I upload, and my personal photo, to an external AI provider solely to verify their validity. I can withdraw this consent at any time, after which my documents will be reviewed manually.",
};

for (const locale of ["ar", "en"] as const) {
  test(`the ${locale} AI consent is the approved text, with no pending marker`, () => {
    const file = new URL(`../src/messages/${locale}.json`, import.meta.url);
    const consent = JSON.parse(readFileSync(file, "utf8")).studentAiConsent as Record<string, unknown>;

    assert.equal(consent.text, approved[locale]);
    assert.equal("_textTodo" in consent, false);
  });
}
