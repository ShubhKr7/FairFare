// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

import { useScrollEffects } from "../../../../src/controllers/all-friends/scroll";

describe("useScrollEffects", () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
  });

  it("scrolls to the top on mount — smoothly, then instantly", () => {
    renderHook(() => useScrollEffects());

    // two mount effects: handleScrollTop() then the instant scroll
    expect(window.scrollTo).toHaveBeenCalledTimes(2);
    expect(window.scrollTo).toHaveBeenNthCalledWith(1, {
      top: 0,
      left: 0,
      behavior: "smooth",
    });
    expect(window.scrollTo).toHaveBeenNthCalledWith(2, { top: 0, behavior: "auto" });
  });
});
