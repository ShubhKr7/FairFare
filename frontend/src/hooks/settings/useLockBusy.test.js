import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { useLockBusy } from "./useSettingsStates";

describe("useLockBusy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof useLockBusy).toBe("function");
  });

  it("should return lockBusy and setLockBusy", () => {
    const { lockBusy, setLockBusy } = useLockBusy();
    expect(typeof lockBusy).toBe("boolean");
    expect(typeof setLockBusy).toBe("function");
  });
});