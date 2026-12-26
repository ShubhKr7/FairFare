// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/login/index.test.js
// -----------------------------------------------------------------------------
// Barrel export tests for the login controllers: every re-export must be
// the same function that the source module defines.
// =============================================================================

import { describe, it, expect } from "vitest";
import {
  useHandleScrollTop,
  useLoginMount,
  useHandleLoginSubmit,
  useHandleGoogleAuth,
} from "../../../../src/controllers/login";
import {
  useHandleScrollTop as sourceScrollTop } from "../../../../src/controllers/login/handleScrollTop";
import { useLoginMount as sourceMount } from "../../../../src/controllers/login/mount";
import { useHandleLoginSubmit as sourceSubmit } from "../../../../src/controllers/login/handleLoginSubmit";
import { useHandleGoogleAuth as sourceGoogle } from "../../../../src/controllers/login/handleGoogleAuth";

// ---------------------------------------------------------------------------
// Module mocks — keep the real firebase bootstrap (initializeApp +
// getMessaging) out of jsdom, where it rejects at module load
// ---------------------------------------------------------------------------
vi.mock("firebase/auth", () => ({
  signInWithPopup: vi.fn(),
}));

vi.mock("../../../../firebase", () => ({
  auth: {},
  googleProvider: {},
}));

describe("controllers/login barrel", () => {
  it("re-exports every login controller from its source module", () => {
    expect(useHandleScrollTop).toBe(sourceScrollTop);
    expect(useLoginMount).toBe(sourceMount);
    expect(useHandleLoginSubmit).toBe(sourceSubmit);
    expect(useHandleGoogleAuth).toBe(sourceGoogle);
  });
});
