// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/hooks/quick-add-expense-modal/useQuickAddExpenseStates.test.js
// Unit tests for the useQuickAddExpenseStates hook
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn((key) => (key === "id" ? "user_123" : undefined)),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("react-hot-toast", () => {
  const mockToastFn = Object.assign(vi.fn(), {
    error: vi.fn(),
    success: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  });
  return {
    default: mockToastFn,
    toast: mockToastFn,
  };
});

import { useQuickAddExpenseStates } from "../../../../src/hooks/quick-add-expense-modal/useQuickAddExpenseStates";

describe("useQuickAddExpenseStates hook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns default state with initialMode 'personal'", () => {
    const { result } = renderHook(
      ({ initialMode }) => useQuickAddExpenseStates({ initialMode }),
      { initialProps: { initialMode: "personal" } }
    );

    const {
      mode, setMode,
      description, setDescription,
      amount, setAmount,
      loading, setLoading,
      trips, setTrips,
      searchQuery, setSearchQuery,
      tripsLoading, setTripsLoading,
      friends, setFriends,
      selectedFriends, setSelectedFriends,
      splitMode, setSplitMode,
      customAmounts, setCustomAmounts,
      paidBy, setPaidBy,
      friendsLoading, setFriendsLoading,
      isFriendsFormOpen, setIsFriendsFormOpen,
      includeMe, setIncludeMe,
      magicPrompt, setMagicPrompt,
      isMagicLoading, setIsMagicLoading,
      isListening, setIsListening,
      showManual, setShowManual,
      highlightFields, setHighlightFields,
      recognitionRef,
      successOverlay, setSuccessOverlay,
      prefillImageRef,
    } = result.current;

    expect(mode).toBe("personal");
    expect(description).toBe("");
    expect(amount).toBe("");
    expect(loading).toBe(false);
    expect(trips).toEqual([]);
    expect(searchQuery).toBe("");
    expect(tripsLoading).toBe(false);
    expect(friends).toEqual([]);
    expect(selectedFriends).toEqual([]);
    expect(splitMode).toBe("equally");
    expect(Object.keys(customAmounts)).toEqual([]);
    expect(paidBy).toBe("");
    expect(friendsLoading).toBe(false);
    expect(isFriendsFormOpen).toBe(false);
    expect(includeMe).toBe(true);
    expect(magicPrompt).toBe("");
    expect(isMagicLoading).toBe(false);
    expect(isListening).toBe(false);
    expect(showManual).toBe(false);
    expect(highlightFields).toBe(false);
    expect(recognitionRef).toBeDefined();
    expect(successOverlay).toBe(null);
    expect(prefillImageRef).toBeDefined();
  });

  it("applies initialMode from options", () => {
    const { result } = renderHook(
      ({ initialMode }) => useQuickAddExpenseStates({ initialMode }),
      { initialProps: { initialMode: "friends" } }
    );

    expect(result.current.mode).toBe("friends");
  });

  it("initializes all setters as functions", () => {
    const { result } = renderHook(
      ({ initialMode }) => useQuickAddExpenseStates({ initialMode }),
      { initialProps: { initialMode: "personal" } }
    );

    const setters = [
      "setMode", "setDescription", "setAmount", "setTrips", "setSearchQuery",
      "setTripsLoading", "setFriends", "setSelectedFriends", "setSplitMode",
      "setCustomAmounts", "setPaidBy", "setFriendsLoading", "setIsFriendsFormOpen",
      "setIncludeMe", "setMagicPrompt", "setIsMagicLoading", "setIsListening",
      "setShowManual", "setHighlightFields",
    ];

    setters.forEach((setter) => {
      expect(typeof result.current[setter]).toBe("function");
    });
  });

  it("updates mode via setter and re-renders", async () => {
    const { result, rerender } = renderHook(
      ({ initialMode }) => useQuickAddExpenseStates({ initialMode }),
      { initialProps: { initialMode: "personal" } }
    );

    act(() => {
      result.current.setMode("friends");
    });

    expect(result.current.mode).toBe("friends");

    // Re-render with new mode
    rerender(
      ({ initialMode }) => useQuickAddExpenseStates({ initialMode }),
      { initialProps: { initialMode: "friends" } }
    );

    expect(result.current.mode).toBe("friends");
  });

  it("initializes with showManual false and highlightFields false by default", () => {
    const { result } = renderHook(
      ({ initialMode }) => useQuickAddExpenseStates({ initialMode }),
      { initialProps: { initialMode: "personal" } }
    );

    expect(result.current.showManual).toBe(false);
    expect(result.current.highlightFields).toBe(false);
  });

  it("sets recognitionRef as a ref object", () => {
    const { result } = renderHook(
      ({ initialMode }) => useQuickAddExpenseStates({ initialMode }),
      { initialProps: { initialMode: "personal" } }
    );

    expect(result.current.recognitionRef).toBeDefined();
    expect(typeof result.current.recognitionRef.current).toBe("object");
  });

  it("falls back to personal mode when no initialMode is provided", () => {
    const { result } = renderHook(() => useQuickAddExpenseStates({}));

    expect(result.current.mode).toBe("personal");
  });
});
