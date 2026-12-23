// =============================================================================
// frontend/tests/unit/hooks/edit-personal-transaction/
//   useEditPersonalTransactionStates.test.js
// Unit tests for the edit-personal-transaction state hooks
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  useFormState,
  useOverlayState,
  useLoadingState,
  useEditPersonalTransactionStates,
} from "../../../../src/hooks/edit-personal-transaction/useEditPersonalTransactionStates";

describe("useFormState", () => {
  it("seeds the form with today's date and current time", () => {
    const { result } = renderHook(() => useFormState());
    const today = new Date().toLocaleDateString("en-CA");
    const now = new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });
    expect(result.current.form).toEqual({
      description: "",
      amount: "",
      date: today,
      time: now,
    });
  });

  it("replaces the form via setForm", () => {
    const { result } = renderHook(() => useFormState());
    act(() => {
      result.current.setForm({
        description: "dinner",
        amount: "40",
        date: "2026-12-23",
        time: "19:30",
      });
    });
    expect(result.current.form).toEqual({
      description: "dinner",
      amount: "40",
      date: "2026-12-23",
      time: "19:30",
    });
  });
});

describe("useOverlayState", () => {
  it("initialises with no overlays open", () => {
    const { result } = renderHook(() => useOverlayState());
    expect(result.current.successOverlay).toBe(false);
    expect(result.current.errorOverlay).toBeNull();
  });

  it("opens and closes overlays via setters", () => {
    const { result } = renderHook(() => useOverlayState());
    act(() => {
      result.current.setSuccessOverlay(true);
      result.current.setErrorOverlay("Something went wrong");
    });
    expect(result.current.successOverlay).toBe(true);
    expect(result.current.errorOverlay).toBe("Something went wrong");

    act(() => {
      result.current.setSuccessOverlay(false);
      result.current.setErrorOverlay(null);
    });
    expect(result.current.successOverlay).toBe(false);
    expect(result.current.errorOverlay).toBeNull();
  });
});

describe("useLoadingState", () => {
  it("initialises isLoading to false", () => {
    const { result } = renderHook(() => useLoadingState());
    expect(result.current.isLoading).toBe(false);
  });

  it("toggles isLoading via setIsLoading", () => {
    const { result } = renderHook(() => useLoadingState());
    act(() => {
      result.current.setIsLoading(true);
    });
    expect(result.current.isLoading).toBe(true);
    act(() => {
      result.current.setIsLoading(false);
    });
    expect(result.current.isLoading).toBe(false);
  });
});

describe("useEditPersonalTransactionStates (combined)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns every state group keyed by its sub-hook name", () => {
    const { result } = renderHook(() => useEditPersonalTransactionStates());
    expect(result.current.useFormState.form.description).toBe("");
    expect(result.current.useOverlayState.successOverlay).toBe(false);
    expect(result.current.useLoadingState.isLoading).toBe(false);
  });
});
