// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";

import { useNavigation } from "../../../../src/controllers/all-friends/navigation";

const setHistoryLength = (value) => {
  Object.defineProperty(window.history, "length", {
    configurable: true,
    get: () => value,
  });
};

describe("useNavigation", () => {
  const navigate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    // jsdom's History#length is a getter-only property — restore it
    Object.defineProperty(window.history, "length", {
      configurable: true,
      value: 1,
    });
  });

  it("goes back to /dashboard when browser history is available", () => {
    setHistoryLength(5);

    const { result } = renderHook(() => useNavigation(navigate, {}));
    result.current.handleBack();

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith("/dashboard");
  });

  it("navigates to the saved destination when there is no history", () => {
    setHistoryLength(1);

    const { result } = renderHook(() =>
      useNavigation(navigate, { state: { from: "/profile" } })
    );
    result.current.handleBack();

    expect(navigate).toHaveBeenCalledWith("/profile", { replace: true });
  });

  it("falls back to /dashboard (replace) when there is no history and no saved destination", () => {
    setHistoryLength(1);

    const { result } = renderHook(() => useNavigation(navigate, {}));
    result.current.handleBack();

    expect(navigate).toHaveBeenCalledWith("/dashboard", { replace: true });
  });

  it("falls back to /dashboard (replace) when location.state is undefined", () => {
    setHistoryLength(1);

    const { result } = renderHook(() => useNavigation(navigate, { state: undefined }));
    result.current.handleBack();

    expect(navigate).toHaveBeenCalledWith("/dashboard", { replace: true });
  });
});
