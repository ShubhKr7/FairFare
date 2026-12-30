// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/signup/handleScrollTop.test.js
// -----------------------------------------------------------------------------
// Unit tests for the sign-up scroll-to-top controller.
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useHandleScrollTop } from "../../../../src/controllers/signup/handleScrollTop";

describe("useHandleScrollTop (signup)", () => {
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
    const { result, rerender } = renderHook(() => useHandleScrollTop());
    const stable = result.current.handleScrollTop;

    rerender();

    expect(result.current.handleScrollTop).toBe(stable);
  });
});
