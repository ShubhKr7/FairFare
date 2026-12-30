// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/referralSignUp/index.test.js
// -----------------------------------------------------------------------------
// Barrel export tests for the referralSignUp controllers: every re-export
// must be the same hook that the source module defines.
// =============================================================================

import { describe, it, expect, vi } from "vitest";

// Mock the root firebase bootstrap to avoid getMessaging unsupported-browser error in JSDOM
vi.mock("../../../../firebase", () => ({
  auth: {},
  googleProvider: {},
  messaging: {},
}));

import {
  useHandleScrollTop,
  useReferralMount,
  useCheckUsername,
  useHandleOtpSend,
  useHandleOtpVerify,
  useHandleOtpChange,
  useHandleGoogleAuth,
} from "../../../../src/controllers/referralSignUp";
import {
  useHandleScrollTop as sourceScroll,
} from "../../../../src/controllers/referralSignUp/handleScrollTop";
import { useReferralMount as sourceMount } from "../../../../src/controllers/referralSignUp/mount";
import { useCheckUsername as sourceCheck } from "../../../../src/controllers/referralSignUp/checkUsername";
import { useHandleOtpSend as sourceOtpSend } from "../../../../src/controllers/referralSignUp/handleOtpSend";
import { useHandleOtpVerify as sourceOtpVerify } from "../../../../src/controllers/referralSignUp/handleOtpVerify";
import { useHandleOtpChange as sourceOtpChange } from "../../../../src/controllers/referralSignUp/handleOtpChange";
import { useHandleGoogleAuth as sourceGoogle } from "../../../../src/controllers/referralSignUp/handleGoogleAuth";

describe("controllers/referralSignUp barrel", () => {
  it("re-exports every controller hook from its source module", () => {
    expect(useHandleScrollTop).toBe(sourceScroll);
    expect(useReferralMount).toBe(sourceMount);
    expect(useCheckUsername).toBe(sourceCheck);
    expect(useHandleOtpSend).toBe(sourceOtpSend);
    expect(useHandleOtpVerify).toBe(sourceOtpVerify);
    expect(useHandleOtpChange).toBe(sourceOtpChange);
    expect(useHandleGoogleAuth).toBe(sourceGoogle);
  });
});
