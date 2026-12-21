// =============================================================================
// tests/unit/utils/mailService.env-missing.test.js
// -----------------------------------------------------------------------------
// TIER:   UNIT
// TARGET: utils/mailService.js  (sendMail — env-var-missing guard, lines 9-14)
//
// WHY THIS SEPARATE FILE EXISTS
//   mailService.js captures MAIL_SERVICE_URL / MAIL_SERVICE_PASSWORD into
//   module-level consts AT IMPORT TIME. In a normal test run the setup file
//   (setup.jest.js) has already set those vars, so the const values are the
//   test URLs — the "env vars missing" guard can never fire in the same file.
//
//   Each Jest test FILE gets its own module registry (Jest 30 has no
//   unstable_resetModuleRegistry, and even if it did the consts would already
//   be bound). So this file deletes the env vars BEFORE importing mailService.js
//   and restores them in afterAll: the freshly-evaluated module sees
//   MAIL_SERVICE_URL === undefined and hits the missing-const branch.
//
// WHAT THIS FILE COVERS
//   - sendMail logs a configuration error and returns without calling axios.
// =============================================================================

import { jest, expect, describe, test, beforeAll, afterAll } from "@jest/globals";

// The axios mock is registered but never used (sendMail must not reach it).
await jest.unstable_mockModule("axios", () => ({
  default: { post: jest.fn().mockResolvedValue({ status: 200 }) },
}));

// Remove the vars before the module under test evaluates, so its consts are
// undefined. Restored in afterAll so other files in the same worker are fine.
const savedUrl = process.env.MAIL_SERVICE_URL;
const savedPassword = process.env.MAIL_SERVICE_PASSWORD;
delete process.env.MAIL_SERVICE_URL;
delete process.env.MAIL_SERVICE_PASSWORD;

const axios = (await import("axios")).default;
const { sendMail } = await import("../../../utils/mailService.js");

afterAll(() => {
  process.env.MAIL_SERVICE_URL = savedUrl;
  process.env.MAIL_SERVICE_PASSWORD = savedPassword;
});

describe("sendMail (mail service env vars not configured)", () => {
  test("logs a configuration error and does not call axios", async () => {
    const errorSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    const result = await sendMail({ to: "a@b.com", subject: "s", text: "t" });

    expect(result).toBeUndefined();
    expect(axios.post).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledWith(
      "Mail service env vars missing: MAIL_SERVICE_URL or MAIL_SERVICE_PASSWORD"
    );
  });
});
