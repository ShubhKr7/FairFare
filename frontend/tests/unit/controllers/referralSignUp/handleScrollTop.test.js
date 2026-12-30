// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/referralSignUp/handleScrollTop.test.js
// -----------------------------------------------------------------------------
// Unit tests for useHandleScrollTop (smooth-scroll-to-top controller hook).
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useHandleScrollTop } from "../../../../src/controllers/referralSignUp/handleScrollTop";

describe("useHandleScrollTop (referralSignUp)", () => {
  let scrollToSpy;

  beforeEach(() => {
    scrollToSpy = vi.spyOn(window, "scrollTo");
  });

  afterEach(() => {
    scrollToSpy.mockRestore();
  });

  it("scrolls the window to the top smoothly when the handler is called", () => {
    const { result } = renderHook(() => useHandleScrollTop());

    act(() => {
      result.current.handleScrollTop();
    });

    expect(scrollToSpy).toHaveBeenCalledTimes(1);
    expect(scrollToSpy).toHaveBeenCalledWith({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  });

  it("returns a stable handler identity across renders", () => {
    const first = renderHook(() => useHandleScrollTop());
    const stable = first.result.current.handleScrollTop;
    first.rerender();

    expect(first.result.current.handleScrollTop).toBe(stable);
  });
});
