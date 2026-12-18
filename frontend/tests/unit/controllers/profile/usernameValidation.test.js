// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/profile/usernameValidation.test.js
// -----------------------------------------------------------------------------
// Unit tests for the useValidateUsername controller
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useValidateUsername } from "../../../../src/controllers/profile/usernameValidation";

// Mock api
vi.mock("../../../../src/utils/api", () => ({
  default: {
    get: vi.fn(),
  },
}));

const api = (await import("../../../../src/utils/api")).default;

describe("useValidateUsername controller", () => {
  const debouncedQuery = "testuser";
  const userId = "user_123";
  const controllerRef = { current: null };
  const setIsUsernameAvailable = vi.fn();
  const setCheckingUsername = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    controllerRef.current = null;
    api.get.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sets available true and aborts when debouncedQuery is empty", async () => {
    renderHook(() => useValidateUsername("", userId, controllerRef, setIsUsernameAvailable, setCheckingUsername));

    await act(async () => {
      // wait for effect
    });

    expect(setIsUsernameAvailable).toHaveBeenCalledWith(true);
    expect(setCheckingUsername).not.toHaveBeenCalled();
    expect(controllerRef.current).toBeNull();
  });

  it("aborts an in-flight controller when debouncedQuery clears", async () => {
    const inFlight = new AbortController();
    controllerRef.current = inFlight;
    const abortSpy = vi.spyOn(inFlight, "abort");

    renderHook(() => useValidateUsername("", userId, controllerRef, setIsUsernameAvailable, setCheckingUsername));

    await act(async () => {
      // wait for effect
    });

    expect(setIsUsernameAvailable).toHaveBeenCalledWith(true);
    expect(abortSpy).toHaveBeenCalled();
    expect(controllerRef.current).toBeNull();
  });

  it("aborts previous controller before starting new request", async () => {
    const oldController = new AbortController();
    controllerRef.current = oldController;
    const abortSpy = vi.spyOn(oldController, "abort");

    api.get.mockResolvedValue({ data: { users: [] } });

    renderHook(() => useValidateUsername(debouncedQuery, userId, controllerRef, setIsUsernameAvailable, setCheckingUsername));

    await act(async () => {
      // wait for effect
      await vi.runAllTimersAsync();
    });

    expect(abortSpy).toHaveBeenCalled();
  });

  it("checks username availability and sets available when not taken", async () => {
    api.get.mockResolvedValue({ data: { users: [{ _id: "other_123", username: "otheruser" }] } });

    renderHook(() => useValidateUsername(debouncedQuery, userId, controllerRef, setIsUsernameAvailable, setCheckingUsername));

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(setCheckingUsername).toHaveBeenCalledWith(true);
    expect(api.get).toHaveBeenCalledWith(
      expect.stringContaining(`/user/search?username=${encodeURIComponent(debouncedQuery)}`),
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
    expect(setIsUsernameAvailable).toHaveBeenCalledWith(true);
    expect(setCheckingUsername).toHaveBeenCalledWith(false);
  });

  it("sets available false when username is taken by another user", async () => {
    api.get.mockResolvedValue({ data: { users: [{ _id: "other_123", username: "testuser" }] } });

    renderHook(() => useValidateUsername(debouncedQuery, userId, controllerRef, setIsUsernameAvailable, setCheckingUsername));

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(setIsUsernameAvailable).toHaveBeenCalledWith(false);
  });

  it("allows own username (same userId)", async () => {
    api.get.mockResolvedValue({ data: { users: [{ _id: "user_123", username: "testuser" }] } });

    renderHook(() => useValidateUsername(debouncedQuery, userId, controllerRef, setIsUsernameAvailable, setCheckingUsername));

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(setIsUsernameAvailable).toHaveBeenCalledWith(true);
  });

  it("handles axios cancel error gracefully", async () => {
    const cancelError = new Error("canceled");
    cancelError.name = "CanceledError";
    cancelError.isAxiosError = true;
    api.get.mockRejectedValue(cancelError);

    renderHook(() => useValidateUsername(debouncedQuery, userId, controllerRef, setIsUsernameAvailable, setCheckingUsername));

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    // Should default to true on cancel
    expect(setIsUsernameAvailable).toHaveBeenCalledWith(true);
    expect(setCheckingUsername).toHaveBeenCalledWith(false);
  });

  it("defaults to available true on network error", async () => {
    api.get.mockRejectedValue(new Error("Network error"));

    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    renderHook(() => useValidateUsername(debouncedQuery, userId, controllerRef, setIsUsernameAvailable, setCheckingUsername));

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(setIsUsernameAvailable).toHaveBeenCalledWith(true);
    expect(setCheckingUsername).toHaveBeenCalledWith(false);

    consoleSpy.mockRestore();
  });

  it("handles array response directly (not wrapped in users)", async () => {
    api.get.mockResolvedValue({ data: [{ _id: "other_123", username: "testuser" }] });

    renderHook(() => useValidateUsername(debouncedQuery, userId, controllerRef, setIsUsernameAvailable, setCheckingUsername));

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(setIsUsernameAvailable).toHaveBeenCalledWith(false);
  });

  it("cleans up controller on unmount", async () => {
    api.get.mockImplementation(() => new Promise(() => {})); // never resolves

    const { unmount } = renderHook(() => useValidateUsername(debouncedQuery, userId, controllerRef, setIsUsernameAvailable, setCheckingUsername));

    // Unmount before request completes
    unmount();

    // Controller should be aborted
    expect(controllerRef.current).toBeNull();
  });

  it("re-runs effect when debouncedQuery changes", async () => {
    api.get.mockResolvedValue({ data: { users: [] } });

    const { result, rerender } = renderHook(
      ({ query }) => useValidateUsername(query, userId, controllerRef, setIsUsernameAvailable, setCheckingUsername),
      { initialProps: { query: "test1" } }
    );

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(api.get).toHaveBeenCalledTimes(1);

    // Change query
    rerender({ query: "test2" });

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(api.get).toHaveBeenCalledTimes(2);
  });
});