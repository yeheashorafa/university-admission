import { confirmationToken } from "./confirmation-token";
import { expect, test } from "./helpers";

// The log mailer decodes quoted-printable before it writes, so the log holds the link as it was sent.
const mail = (email: string, token: string) =>
  [
    `To: ${email}`,
    "Content-Type: multipart/alternative; boundary=abc",
    "",
    "--abc",
    "Content-Transfer-Encoding: quoted-printable",
    "",
    `Confirm email: http://127.0.0.1:3010/en/verify-email?token=${token}`,
    `[I did not ask for this](http://127.0.0.1:3010/en/verify-email?token=${token}&action=cancel)`,
  ].join("\r\n");

test("a confirmation token is read from the email exactly as it was sent", () => {
  // Random tokens may begin with what looks like a quoted-printable "=" after `token=`.
  for (const token of [`3D${"a".repeat(62)}`, `3D3D${"b".repeat(60)}`, "c".repeat(64)]) {
    expect(confirmationToken(mail("one@e2e.test", token), "one@e2e.test")).toBe(token);
  }
});

test("the token is taken from the last email of that address", () => {
  const log = [mail("one@e2e.test", "a".repeat(64)), mail("one@e2e.test", "b".repeat(64)), mail("two@e2e.test", "c".repeat(64))].join("\r\n");
  expect(confirmationToken(log, "one@e2e.test")).toBe("b".repeat(64));
});
