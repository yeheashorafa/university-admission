import test from "node:test";
import assert from "node:assert/strict";
import type { InternalAxiosRequestConfig } from "axios";
import { apiClient } from "../src/lib/api/client";
import { resendVerificationEmail } from "../src/services/auth.service";

test("resending the verification link sends the email address the backend requires", async () => {
  const sent: InternalAxiosRequestConfig[] = [];
  apiClient.defaults.adapter = async (config) => {
    sent.push(config);
    return { data: { success: true }, status: 200, statusText: "OK", headers: {}, config };
  };

  await resendVerificationEmail("student@example.com");

  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "/auth/email/verification-notification");
  assert.deepEqual(JSON.parse(String(sent[0].data)), { email: "student@example.com" });
});
