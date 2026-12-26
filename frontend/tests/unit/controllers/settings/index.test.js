// =============================================================================
// frontend/tests/unit/controllers/settings/index.test.js
// -----------------------------------------------------------------------------
// Barrel export test for settings controllers
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect } from "vitest";

describe("settings controllers barrel exports", () => {
  it("exports useFetchLockState", async () => {
    const { useFetchLockState } = await import(
      "../../../../src/controllers/settings"
    );
    expect(typeof useFetchLockState).toBe("function");
  });

  it("exports useLockTimeout", async () => {
    const { useLockTimeout } = await import(
      "../../../../src/controllers/settings"
    );
    expect(typeof useLockTimeout).toBe("function");
  });

  it("exports usePinSetupController", async () => {
    const { usePinSetupController } = await import(
      "../../../../src/controllers/settings"
    );
    expect(typeof usePinSetupController).toBe("function");
  });

  it("exports useAppLockToggle", async () => {
    const { useAppLockToggle } = await import(
      "../../../../src/controllers/settings"
    );
    expect(typeof useAppLockToggle).toBe("function");
  });

  it("exports useSignOut", async () => {
    const { useSignOut } = await import(
      "../../../../src/controllers/settings"
    );
    expect(typeof useSignOut).toBe("function");
  });
});
