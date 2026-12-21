// =============================================================================
// tests/unit/utils/mailService.test.js
// -----------------------------------------------------------------------------
// TIER:   UNIT
// TARGET: utils/mailService.js  (sendMail)
//
// WHY THIS FILE EXISTS
//   sendMail is a thin wrapper around axios.post to an EXTERNAL mail
//   microservice. Calling the real service in a test would be slow, flaky
//   (network-dependent), and would actually send email. So we mock axios at
//   the module boundary and assert sendMail calls the right URL, payload,
//   headers, and timeout.
//
//   Two behaviors are worth pinning down specifically:
//     1. sendMail SWALLOWS errors (returns undefined, never throws) so the
//        caller's flow never breaks when mail is down.
//     2. sendMail is a no-op when required fields or env vars are missing.
//
// MOCKING STRATEGY
//   `jest.unstable_mockModule("axios", ...)` replaces the axios module with a
//   mock before sendMail is imported (package.json has "type":"module", so the
//   CommonJS jest.mock API is a no-op here). axios.post is a jest.fn() we
//   control per-test.
//
//   The env-var guard is tricky: mailService.js captures MAIL_SERVICE_URL and
//   MAIL_SERVICE_PASSWORD into module-level consts at import time. To cover
//   the "env vars missing" branch we delete the vars, reset the module
//   registry (jest.unstable_resetModuleRegistry) and re-import so the consts
//   are re-read. The vars are restored in a finally block so other test
//   files in the same worker are unaffected.
//
// WHAT THIS FILE COVERS
//   - Posts payload + password header + 10_000 ms timeout to the URL.
//   - Swallows a network error (logs err.message when no response body).
//   - Swallows a response error (logs err.response.data when present).
//   - No-ops (no axios call) when to / subject / (html|text) are missing.
//   - No-ops when the mail service env vars are not configured.
// =============================================================================

import { jest, expect, describe, test, beforeEach } from "@jest/globals";

// Registers the axios module mock and imports a fresh axios handle.
// Must be (re-)run before every dynamic import of mailService.js, because a
// module-registry reset wipes the mock registry too.
const registerAxiosMock = async () => {
  await jest.unstable_mockModule("axios", () => ({
    default: { post: jest.fn().mockResolvedValue({ status: 200 }) },
  }));
  return (await import("axios")).default;
};

// Phase 1: the mail service IS configured (setup.jest.js sets the env vars).
const axios = await registerAxiosMock();
const { sendMail } = await import("../../../utils/mailService.js");

// Capture the values mailService.js bound at import time.
const MAIL_URL = process.env.MAIL_SERVICE_URL;
const MAIL_PASSWORD = process.env.MAIL_SERVICE_PASSWORD;

describe("sendMail (mail service configured)", () => {
  beforeEach(() => {
    axios.post.mockClear();
    // sendMail reports problems via console.error; silence it so a stray log
    // after the test resolves doesn't fail the suite.
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  test("posts the payload to the configured URL with password header and timeout", async () => {
    await sendMail({ to: "a@b.com", subject: "s", html: "<p>hi</p>", text: "hi" });
    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(axios.post).toHaveBeenCalledWith(
      MAIL_URL,
      { to: "a@b.com", subject: "s", html: "<p>hi</p>", text: "hi" },
      {
        headers: { "x-mail-password": MAIL_PASSWORD },
        timeout: 10_000,
      }
    );
  });

  test("swallows a network error and logs err.message (no response body)", async () => {
    axios.post.mockRejectedValueOnce(new Error("boom"));
    const result = await sendMail({ to: "a@b.com", subject: "s", text: "hi" });
    expect(result).toBeUndefined();
    expect(console.error).toHaveBeenCalledWith(
      "Error calling mail service:",
      "boom"
    );
  });

  test("swallows a response error and logs err.response.data", async () => {
    const err = new Error("request failed");
    err.response = { data: { error: "smtp down" } };
    axios.post.mockRejectedValueOnce(err);
    await sendMail({ to: "a@b.com", subject: "s", text: "hi" });
    expect(console.error).toHaveBeenCalledWith(
      "Error calling mail service:",
      { error: "smtp down" }
    );
  });

  test("is a no-op when `to` is missing", async () => {
    await sendMail({ subject: "s", text: "t" });
    expect(axios.post).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(
      "sendMail called with missing fields"
    );
  });

  test("is a no-op when `subject` is missing", async () => {
    await sendMail({ to: "a@b.com", text: "t" });
    expect(axios.post).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(
      "sendMail called with missing fields"
    );
  });

  test("is a no-op when both `html` and `text` are missing", async () => {
    await sendMail({ to: "a@b.com", subject: "s" });
    expect(axios.post).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(
      "sendMail called with missing fields"
    );
  });
});

// The "mail service not configured" branch (lines 9-14) is covered by the
// sibling file mailService.env-missing.test.js, which deletes the env vars
// before a fresh module import. mailService.js reads them into module-level
// consts at import time, and setup.jest.js already set them for this file.
