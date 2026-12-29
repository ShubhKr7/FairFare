// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/login/mount.test.js
// -----------------------------------------------------------------------------
// Unit tests for useLoginMount: scrolls to top on mount, and deep-links to
// the dashboard when a session "id" cookie is already present.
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
import { useLoginMount } from "../../../../src/controllers/login/mount";

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------
const cookieGetMock = vi.fn(() => undefined);

vi.mock("js-cookie", () => ({
  default: {
    get: (...args) => cookieGetMock(...args),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("useLoginMount", () => {
  let navigateMock;
  let handleScrollTopMock;
  let consoleErrorSpy;

  beforeEach(() => {
    navigateMock = vi.fn();
    handleScrollTopMock = vi.fn();
    consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
  });

  afterEach(() => {
    vi.resetAllMocks();
    consoleErrorSpy.mockRestore();
  });

  it("scrolls to the top on mount", () => {
    renderHook(() => useLoginMount(navigateMock, handleScrollTopMock));

    expect(handleScrollTopMock).toHaveBeenCalledTimes(1);
  });

  it("stays on the login page when no session cookie is present", () => {
    cookieGetMock.mockReturnValue(undefined);

    renderHook(() => useLoginMount(navigateMock, handleScrollTopMock));

    expect(cookieGetMock).toHaveBeenCalledWith("id");
    expect(navigateMock).not.toHaveBeenCalled();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it("redirects to the dashboard when a session cookie is present", () => {
    cookieGetMock.mockReturnValue("user_123");

    renderHook(() => useLoginMount(navigateMock, handleScrollTopMock));

    expect(navigateMock).toHaveBeenCalledTimes(1);
    expect(navigateMock).toHaveBeenCalledWith("/dashboard");
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it("logs an error when navigating to the dashboard throws", () => {
    cookieGetMock.mockReturnValue("user_123");
    navigateMock.mockImplementation(() => {
      throw new Error("navigation unavailable");
    });

    renderHook(() => useLoginMount(navigateMock, handleScrollTopMock));

    expect(navigateMock).toHaveBeenCalledWith("/dashboard");
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    expect(consoleErrorSpy.mock.calls[0][0]).toBe(
      "Error navigating after cookie check:"
    );
  });

  it("returns an empty object so pages stay logic-free", () => {
    const { result } = renderHook(() =>
      useLoginMount(navigateMock, handleScrollTopMock)
    );

    expect(result.current).toEqual({});
  });
});
