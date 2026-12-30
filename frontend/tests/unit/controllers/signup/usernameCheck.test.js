// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/signup/usernameCheck.test.js
// -----------------------------------------------------------------------------
// Unit tests for the debounced username-availability check.
// =============================================================================

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";
import { act, renderHook } from "@testing-library/react";

const { axiosGetMock } = vi.hoisted(() => ({
  axiosGetMock: vi.fn(),
}));

vi.mock("axios", () => ({
  default: { get: (...args) => axiosGetMock(...args), post: vi.fn() },
}));

import { useUsernameCheck } from "../../../../src/controllers/signup/usernameCheck";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const DEBOUNCE_MS = 500;

describe("useUsernameCheck", () => {
  const setUsernameAvailable = vi.fn();
  const setCheckingUsername = vi.fn();
  let consoleSpy;

  beforeEach(() => {
    vi.useFakeTimers();
    axiosGetMock.mockReset();
    setUsernameAvailable.mockReset();
    setCheckingUsername.mockReset();
    consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    consoleSpy.mockRestore();
  });

  const renderUsernameCheck = (username) =>
    renderHook(
      (name) => useUsernameCheck(name, setUsernameAvailable, setCheckingUsername),
      { initialProps: username }
    );

  it("clears both flags without requesting when the username is empty or short", () => {
    renderUsernameCheck("");
    act(() => {});

    expect(setUsernameAvailable).toHaveBeenNthCalledWith(1, null);
    expect(setCheckingUsername).toHaveBeenNthCalledWith(1, false);
    expect(axiosGetMock).not.toHaveBeenCalled();

    renderUsernameCheck("ab");
    act(() => {});

    expect(setUsernameAvailable).toHaveBeenLastCalledWith(null);
    expect(setCheckingUsername).toHaveBeenLastCalledWith(false);
    expect(axiosGetMock).not.toHaveBeenCalled();
  });

  it("debounces the request and reports availability after 500 ms", async () => {
    axiosGetMock.mockResolvedValue({ data: { available: true } });

    const { rerender } = renderUsernameCheck("john");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    });

    expect(setCheckingUsername).toHaveBeenNthCalledWith(1, true);
    expect(axiosGetMock).toHaveBeenCalledTimes(1);
    expect(axiosGetMock).toHaveBeenCalledWith(
      `${API_BASE}/user/check-username/john`
    );
    expect(setUsernameAvailable).toHaveBeenLastCalledWith(true);
    expect(setCheckingUsername).toHaveBeenLastCalledWith(false);
  });

  it("cancels the pending request when the username changes", async () => {
    axiosGetMock.mockResolvedValue({ data: { available: false } });

    const { rerender } = renderUsernameCheck("john");
    // 300 ms in: the first request is still waiting on its 500 ms timer.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    rerender("john.d");
    // The first timer's deadline has now passed, but it was cancelled —
    // nothing may fire.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(axiosGetMock).not.toHaveBeenCalled();
    expect(setCheckingUsername).not.toHaveBeenCalled();

    // Only the new debounce timer is armed: one request for "john.d".
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(axiosGetMock).toHaveBeenCalledTimes(1);
    expect(axiosGetMock).toHaveBeenCalledWith(
      `${API_BASE}/user/check-username/john.d`
    );
    expect(setUsernameAvailable).toHaveBeenLastCalledWith(false);
    expect(setCheckingUsername).toHaveBeenLastCalledWith(false);
  });

  it("encodes special characters in the request path", async () => {
    axiosGetMock.mockResolvedValue({ data: { available: false } });

    const { unmount } = renderUsernameCheck("john doe");
    unmount();

    renderUsernameCheck("john@doe");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    });

    expect(axiosGetMock).toHaveBeenLastCalledWith(
      `${API_BASE}/user/check-username/john%40doe`
    );
    expect(setUsernameAvailable).toHaveBeenLastCalledWith(false);
  });

  it("clears the result and reports the failure when the request rejects", async () => {
    axiosGetMock.mockRejectedValue(new Error("boom"));

    renderUsernameCheck("john");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    });

    expect(setUsernameAvailable).toHaveBeenLastCalledWith(null);
    expect(setCheckingUsername).toHaveBeenLastCalledWith(false);
    expect(consoleSpy).toHaveBeenCalled();
  });
});
