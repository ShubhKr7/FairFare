import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { useLockTimeoutSec } from "./useSettingsStates";

describe("useLockTimeoutSec", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof useLockTimeoutSec).toBe("function");
  });

  it("should return lockTimeoutSec and setLockTimeoutSec", () => {
    const { lockTimeoutSec, setLockTimeoutSec } = useLockTimeoutSec();
    expect(typeof lockTimeoutSec).toBe("number");
    expect(typeof setLockTimeoutSec).toBe("function");
  });
});