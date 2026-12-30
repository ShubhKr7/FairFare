// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/referralSignUp/checkUsername.test.js
// -----------------------------------------------------------------------------
// Unit tests for useCheckUsername: the 500ms-debounced live username
// availability check.
// =============================================================================

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";
import { renderHook } from "@testing-library/react";

const { apiGetMock } = vi.hoisted(() => ({ apiGetMock: vi.fn() }));

vi.mock("../../../../src/utils/api", () => ({
  default: { get: (...args) => apiGetMock(...args) },
}));

import { useCheckUsername } from "../../../../src/controllers/referralSignUp/checkUsername";

const runCheck = async () => {
  // Flush the debounce, then let the async request settle.
  await vi.advanceTimersByTimeAsync(500);
};

describe("useCheckUsername", () => {
  let setUsernameAvailable;
  let setCheckingUsername;

  beforeEach(() => {
    vi.useFakeTimers();
    setUsernameAvailable = vi.fn();
    setCheckingUsername = vi.fn();
    apiGetMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("resets availability and checking flags when the username is empty", () => {
    renderHook(() => useCheckUsername("", setUsernameAvailable, setCheckingUsername));

    expect(setUsernameAvailable).toHaveBeenCalledWith(null);
    expect(setCheckingUsername).toHaveBeenCalledWith(false);
    expect(apiGetMock).not.toHaveBeenCalled();
  });

  it("resets the flags for usernames shorter than 3 characters", async () => {
    renderHook(
      ({ name }) =>
        useCheckUsername(name, setUsernameAvailable, setCheckingUsername),
      { initialProps: { name: "ab" } }
    );

    expect(setUsernameAvailable).toHaveBeenCalledWith(null);
    expect(setCheckingUsername).toHaveBeenCalledWith(false);
    expect(apiGetMock).not.toHaveBeenCalled();

    await runCheck();
    expect(apiGetMock).not.toHaveBeenCalled();
  });

  it("debounces: rapid username changes only fire one request for the last value", async () => {
    const { rerender } = renderHook(
      ({ name }) =>
        useCheckUsername(name, setUsernameAvailable, setCheckingUsername),
      { initialProps: { name: "alice" } }
    );

    vi.advanceTimersByTime(300);
    rerender({ name: "alice-smith" });
    vi.advanceTimersByTime(300);
    rerender({ name: "alice-smith-99" });
    apiGetMock.mockResolvedValue({ data: { available: true } });

    await runCheck();

    expect(apiGetMock).toHaveBeenCalledTimes(1);
    expect(apiGetMock).toHaveBeenCalledWith(
      "/user/check-username/alice-smith-99"
    );
  });

  it("reports the availability flag from the API response", async () => {
    apiGetMock.mockResolvedValue({ data: { available: true } });
    renderHook(
      ({ name }) =>
        useCheckUsername(name, setUsernameAvailable, setCheckingUsername),
      { initialProps: { name: "alice" } }
    );

    expect(setCheckingUsername).not.toHaveBeenCalled();

    await runCheck();

    expect(setCheckingUsername).toHaveBeenCalledWith(true);
    expect(setUsernameAvailable).toHaveBeenCalledWith(true);
    expect(setCheckingUsername).toHaveBeenLastCalledWith(false);
  });

  it("encodes the username in the request path", async () => {
    apiGetMock.mockResolvedValue({ data: { available: false } });
    renderHook(
      ({ name }) =>
        useCheckUsername(name, setUsernameAvailable, setCheckingUsername),
      { initialProps: { name: "a b" } }
    );

    await runCheck();

    expect(apiGetMock).toHaveBeenCalledWith("/user/check-username/a%20b");
    expect(setUsernameAvailable).toHaveBeenCalledWith(false);
  });

  it("clears the availability flag when the check request fails", async () => {
    apiGetMock.mockRejectedValue(new Error("network down"));
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    renderHook(
      ({ name }) =>
        useCheckUsername(name, setUsernameAvailable, setCheckingUsername),
      { initialProps: { name: "alice" } }
    );

    await runCheck();

    expect(consoleSpy).toHaveBeenCalledWith(
      "Error checking username availability:",
      expect.any(Error)
    );
    expect(setUsernameAvailable).toHaveBeenCalledWith(null);
    expect(setCheckingUsername).toHaveBeenLastCalledWith(false);
  });
});
