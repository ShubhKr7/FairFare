// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/signup/modal.test.js
// -----------------------------------------------------------------------------
// Unit tests for the legal-modal effects: resetting state when the modal
// closes and cycling through the fake "AI thinking" steps while
// summarizing (800 ms cadence, five steps).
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
import { useModalEffects } from "../../../../src/controllers/signup/modal";

const STEP_SEQUENCE = [
  "Reading document...",
  "Analyzing legal clauses...",
  "Extracting key points...",
  "Simplifying language...",
  "Finalizing summary...",
];

const STEP_MS = 800;

describe("useModalEffects", () => {
  const setIsSummarizing = vi.fn();
  const setShowSummary = vi.fn();
  const setThinkingText = vi.fn();
  let consoleSpy;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    consoleSpy.mockRestore();
  });

  it("returns an empty object", () => {
    const { result } = renderHook(() =>
      useModalEffects(null, false, setIsSummarizing, setShowSummary, setThinkingText)
    );

    expect(result.current).toEqual({});
  });

  it("resets the summarizing state when the modal closes", () => {
    const { rerender } = renderHook(
      (activeModal) =>
        useModalEffects(activeModal, true, setIsSummarizing, setShowSummary, setThinkingText),
      { initialProps: "privacy" }
    );

    rerender(null);
    act(() => {});

    expect(setIsSummarizing).toHaveBeenCalledWith(false);
    expect(setShowSummary).toHaveBeenCalledWith(false);
    expect(setThinkingText).toHaveBeenCalledWith("");
  });

  it("does not reset anything while a modal is open", () => {
    renderHook(
      (activeModal) =>
        useModalEffects(activeModal, false, setIsSummarizing, setShowSummary, setThinkingText),
      { initialProps: "terms" }
    );
    act(() => {});

    expect(setIsSummarizing).not.toHaveBeenCalled();
    expect(setShowSummary).not.toHaveBeenCalled();
    expect(setThinkingText).not.toHaveBeenCalled();
  });

  it("leaves all flags alone while a modal is open and not summarizing", () => {
    renderHook(
      (activeModal) =>
        useModalEffects(activeModal, false, setIsSummarizing, setShowSummary, setThinkingText),
      { initialProps: "terms" }
    );
    act(() => {});

    expect(setIsSummarizing).not.toHaveBeenCalled();
    expect(setShowSummary).not.toHaveBeenCalled();
    expect(setThinkingText).not.toHaveBeenCalled();
  });

  it("starts at the first thinking step and cycles to the next on each 800 ms tick", () => {
    const { rerender } = renderHook(
      (isSummarizing) =>
        useModalEffects("privacy", isSummarizing, setIsSummarizing, setShowSummary, setThinkingText),
      { initialProps: false }
    );

    rerender(true);
    act(() => {});

    // Opening the summary flow shows the first step immediately.
    expect(setThinkingText).toHaveBeenNthCalledWith(1, STEP_SEQUENCE[0]);

    act(() => {
      vi.advanceTimersByTime(STEP_MS);
    });
    expect(setThinkingText).toHaveBeenNthCalledWith(2, STEP_SEQUENCE[1]);

    act(() => {
      vi.advanceTimersByTime(STEP_MS);
    });
    expect(setThinkingText).toHaveBeenNthCalledWith(3, STEP_SEQUENCE[2]);

    expect(setIsSummarizing).not.toHaveBeenCalled();
    expect(setShowSummary).not.toHaveBeenCalled();
  });

  it("finishes the sequence: clears the interval, stops summarizing and reveals the summary", () => {
    renderHook(
      (isSummarizing) =>
        useModalEffects("privacy", isSummarizing, setIsSummarizing, setShowSummary, setThinkingText),
      { initialProps: true }
    );
    act(() => {});

    // 5 steps -> stepIndex runs 1..4 inside the interval; the 4th tick
    // (stepIndex === 4) is the last step, the 5th tick finalizes.
    for (let i = 1; i < STEP_SEQUENCE.length; i++) {
      act(() => {
        vi.advanceTimersByTime(STEP_MS);
      });
      expect(setThinkingText).toHaveBeenNthCalledWith(1 + i, STEP_SEQUENCE[i]);
    }

    act(() => {
      vi.advanceTimersByTime(STEP_MS);
    });

    expect(setIsSummarizing).toHaveBeenCalledWith(false);
    expect(setShowSummary).toHaveBeenCalledWith(true);
  });

  it("clears the interval when the flow stops mid-cycle", () => {
    const { rerender, unmount } = renderHook(
      (isSummarizing) =>
        useModalEffects("privacy", isSummarizing, setIsSummarizing, setShowSummary, setThinkingText),
      { initialProps: true }
    );

    act(() => {
      vi.advanceTimersByTime(STEP_MS);
    });
    rerender(false);
    act(() => {});

    // The tick after re-rendering with isSummarizing=false must stay silent.
    const calls = setThinkingText.mock.calls.length;
    act(() => {
      vi.advanceTimersByTime(STEP_MS * 4);
    });
    expect(setThinkingText.mock.calls.length).toBe(calls);
    expect(setShowSummary).not.toHaveBeenCalled();

    unmount();
  });
});
