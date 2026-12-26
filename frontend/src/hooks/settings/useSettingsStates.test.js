import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { useSettingsStates } from "./useSettingsStates";

describe("useSettingsStates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof useSettingsStates).toBe("function");
  });

  it("should return all settings state hooks", () => {
    const states = useSettingsStates();
    expect(states).toBeDefined();
    expect(states.useStoredUser).toBeDefined();
    expect(states.useLockEnabled).toBeDefined();
    expect(states.useLockBusy).toBeDefined();
    expect(states.usePinInputs).toBeDefined();
    expect(states.useLockTimeoutSec).toBeDefined();
    expect(states.useSignOutConfirm).toBeDefined();
    expect(states.useTimeoutSelect).toBeDefined();
  });

  it("useStoredUser should return user from localStorage", () => {
    const originalLocalStorage = global.localStorage;
    Object.defineProperty(global, "localStorage", {
      value: {
        getItem: vi.fn(() => JSON.stringify({ email: "test@example.com" })),
        setItem: vi.fn(),
      },
      writable: true,
    });

    const states = useSettingsStates();
    expect(states.useStoredUser.user.email).toBe("test@example.com");

    // Restore
    Object.defineProperty(global, "localStorage", {
      value: originalLocalStorage,
      writable: true,
    });
  });
});