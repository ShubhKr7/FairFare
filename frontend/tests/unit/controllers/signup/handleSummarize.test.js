// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/signup/handleSummarize.test.js
// -----------------------------------------------------------------------------
// Unit tests for the "Summarize with AI" trigger.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useHandleSummarize } from "../../../../src/controllers/signup/handleSummarize";

describe("useHandleSummarize (signup)", () => {
  it("kicks off the summarizing flow, hides the summary and picks a random template", () => {
    const setIsSummarizing = vi.fn();
    const setShowSummary = vi.fn();
    const setSummaryTemplateIndex = vi.fn();
    const { result } = renderHook(() =>
      useHandleSummarize(setIsSummarizing, setShowSummary, setSummaryTemplateIndex)
    );

    act(() => {
      result.current.handleSummarize();
    });

    expect(setIsSummarizing).toHaveBeenCalledWith(true);
    expect(setShowSummary).toHaveBeenCalledWith(false);
    expect(setSummaryTemplateIndex).toHaveBeenCalledTimes(1);
    const picked = setSummaryTemplateIndex.mock.calls[0][0];
    expect(picked).toBeGreaterThanOrEqual(0);
    expect(picked).toBeLessThan(3);
  });

  it("returns a stable handler identity across renders", () => {
    const setIsSummarizing = vi.fn();
    const setShowSummary = vi.fn();
    const setSummaryTemplateIndex = vi.fn();
    const { result, rerender } = renderHook(() =>
      useHandleSummarize(setIsSummarizing, setShowSummary, setSummaryTemplateIndex)
    );
    const stable = result.current.handleSummarize;

    rerender();

    expect(result.current.handleSummarize).toBe(stable);
  });
});
