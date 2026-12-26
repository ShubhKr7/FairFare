import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { useLockEnabled } from "./useSettingsStates";

describe("useLockEnabled", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof useLockEnabled).toBe("function");
  });

  it("should return lockEnabled and setLockEnabled", () => {
    const { lockEnabled, setLockEnabled } = useLockEnabled();
    expect(typeof lockEnabled).toBe("boolean");
    expect(typeof setLockEnabled).toBe("function");
  });
});