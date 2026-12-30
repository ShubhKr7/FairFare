// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/signup/index.test.js
// -----------------------------------------------------------------------------
// Barrel tests for the signup controller index — every hook export must be
// the very same function object the source module defines (identity, not
// shape), and the key set must match exactly.
// =============================================================================

import { describe, it, expect, vi } from "vitest";

// The local firebase bootstrap calls getMessaging at module load, which
// rejects in jsdom — keep the real module out of the graph.
vi.mock("../../../../firebase", () => ({
  auth: {},
  googleProvider: {},
  messaging: {},
}));

import * as barrel from "../../../../src/controllers/signup/index";
import { useHandleScrollTop } from "../../../../src/controllers/signup/handleScrollTop";
import { useSignupMount } from "../../../../src/controllers/signup/mount";
import { useUsernameCheck } from "../../../../src/controllers/signup/usernameCheck";
import { useModalEffects } from "../../../../src/controllers/signup/modal";
import { useHandleSummarize } from "../../../../src/controllers/signup/handleSummarize";
import { useHandleOtpSend } from "../../../../src/controllers/signup/handleOtpSend";
import { useHandleOtpVerify } from "../../../../src/controllers/signup/handleOtpVerify";
import { useHandleGoogleAuth } from "../../../../src/controllers/signup/handleGoogleAuth";

describe("controllers/signup barrel (index.js)", () => {
  const exportsMap = {
    useHandleScrollTop,
    useSignupMount,
    useUsernameCheck,
    useModalEffects,
    useHandleSummarize,
    useHandleOtpSend,
    useHandleOtpVerify,
    useHandleGoogleAuth,
  };

  it("re-exports every hook by identity", () => {
    for (const [name, sourceExport] of Object.entries(exportsMap)) {
      expect(barrel[name]).toBe(sourceExport);
    }
  });

  it("exposes exactly the expected key set", () => {
    expect(Object.keys(barrel).sort()).toEqual(
      Object.keys(exportsMap).sort()
    );
  });
});
