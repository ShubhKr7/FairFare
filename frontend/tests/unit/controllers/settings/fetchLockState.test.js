// =============================================================================
// frontend/tests/unit/controllers/settings/fetchLockState.test.js
// -----------------------------------------------------------------------------
// Unit tests for the useFetchLockState controller
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

vi.mock("../../../../src/utils/appLock", () => ({
  isAppLockEnabled: vi.fn(),
  getLockTimeout: vi.fn(),
  fetchAppLockState: vi.fn(),
}));

const { isAppLockEnabled, getLockTimeout, fetchAppLockState } = await import(
  "../../../../src/utils/appLock"
);
const { useFetchLockState } = await import("../../../../src/controllers/settings/fetchLockState");

describe("useFetchLockState controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a callback with correct dependencies", () => {
    const setLockEnabled = vi.fn();
    const setLockTimeoutSec = vi.fn();
    const hook = renderHook(() => useFetchLockState(setLockEnabled, setLockTimeoutSec));

    // Verify the callback exists and is a function
    expect(hook.result.current.fetchLockState).toBeDefined();
    expect(typeof hook.result.current.fetchLockState).toBe("function");
  });

  it("calls isAppLockEnabled and getLockTimeout when invoked", async () => {
    isAppLockEnabled.mockResolvedValue(true);
    getLockTimeout.mockResolvedValue(30);
    fetchAppLockState.mockResolvedValue(undefined);

    const setLockEnabled = vi.fn();
    const setLockTimeoutSec = vi.fn();
    const { result } = renderHook(() => useFetchLockState(setLockEnabled, setLockTimeoutSec));

    await act(async () => {
      await result.current.fetchLockState();
    });

    expect(isAppLockEnabled).toHaveBeenCalled();
    expect(getLockTimeout).toHaveBeenCalled();
    expect(setLockEnabled).toHaveBeenCalledWith(true);
    expect(setLockTimeoutSec).toHaveBeenCalledWith(30);
  });

  it("handles errors from isAppLockEnabled gracefully", async () => {
    isAppLockEnabled.mockRejectedValue(new Error("Network error"));
    fetchAppLockState.mockResolvedValue(undefined);

    const setLockEnabled = vi.fn();
    const setLockTimeoutSec = vi.fn();
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { result } = renderHook(() => useFetchLockState(setLockEnabled, setLockTimeoutSec));

    await act(async () => {
      await result.current.fetchLockState();
    });

    // setLockEnabled should not be called on error (catch block)
    expect(setLockEnabled).not.toHaveBeenCalled();
    // Error should be logged but not throw
    expect(consoleErrorSpy).toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });
});