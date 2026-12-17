// =============================================================================
// frontend/tests/unit/hooks/transaction-history/useExpenseFilters.test.js
// -----------------------------------------------------------------------------
// Unit tests for the useExpenseFilters custom hook
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useExpenseFilters } from "../../../../src/hooks/transaction-history/useExpenseFilters";

describe("useExpenseFilters hook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns initial state with empty filters", () => {
    const { result } = renderHook(() => useExpenseFilters());

    expect(result.current.activeFilters).toEqual({
      searchQuery: "",
      startDate: "",
      endDate: "",
      selectedMonth: "",
    });
    expect(result.current.hasActiveFilters).toBe(false);
  });

  it("updates filters when handleApplyFilters is called", () => {
    const { result } = renderHook(() => useExpenseFilters());

    act(() => {
      result.current.handleApplyFilters({
        searchQuery: "test",
        startDate: "2024-01-01",
        endDate: "2024-01-31",
        selectedMonth: "2024-01",
      });
    });

    expect(result.current.activeFilters).toEqual({
      searchQuery: "test",
      startDate: "2024-01-01",
      endDate: "2024-01-31",
      selectedMonth: "2024-01",
    });
    expect(result.current.hasActiveFilters).toBe(true);
  });

  it("clears all filters when handleClearAllFilters is called", () => {
    const { result } = renderHook(() => useExpenseFilters());

    // First apply some filters
    act(() => {
      result.current.handleApplyFilters({
        searchQuery: "test",
        startDate: "2024-01-01",
        endDate: "2024-01-31",
        selectedMonth: "2024-01",
      });
    });

    expect(result.current.hasActiveFilters).toBe(true);

    // Then clear all
    act(() => {
      result.current.handleClearAllFilters();
    });

    expect(result.current.activeFilters).toEqual({
      searchQuery: "",
      startDate: "",
      endDate: "",
      selectedMonth: "",
    });
    expect(result.current.hasActiveFilters).toBe(false);
  });

  it("detects active filters when only searchQuery is set", () => {
    const { result } = renderHook(() => useExpenseFilters());

    act(() => {
      result.current.handleApplyFilters({
        searchQuery: "coffee",
      });
    });

    expect(result.current.hasActiveFilters).toBe(true);
  });

  it("detects active filters when only startDate is set", () => {
    const { result } = renderHook(() => useExpenseFilters());

    act(() => {
      result.current.handleApplyFilters({
        startDate: "2024-01-01",
      });
    });

    expect(result.current.hasActiveFilters).toBe(true);
  });

  it("detects active filters when only endDate is set", () => {
    const { result } = renderHook(() => useExpenseFilters());

    act(() => {
      result.current.handleApplyFilters({
        endDate: "2024-01-31",
      });
    });

    expect(result.current.hasActiveFilters).toBe(true);
  });

  it("detects active filters when only selectedMonth is set", () => {
    const { result } = renderHook(() => useExpenseFilters());

    act(() => {
      result.current.handleApplyFilters({
        selectedMonth: "2024-01",
      });
    });

    expect(result.current.hasActiveFilters).toBe(true);
  });

  it("returns false for hasActiveFilters when searchQuery is only whitespace", () => {
    const { result } = renderHook(() => useExpenseFilters());

    act(() => {
      result.current.handleApplyFilters({
        searchQuery: "   ",
      });
    });

    expect(result.current.hasActiveFilters).toBe(false);
  });

  it("provides setActiveFilters for direct state manipulation", () => {
    const { result } = renderHook(() => useExpenseFilters());

    act(() => {
      result.current.setActiveFilters({
        searchQuery: "direct",
        startDate: "",
        endDate: "",
        selectedMonth: "",
      });
    });

    expect(result.current.activeFilters.searchQuery).toBe("direct");
    expect(result.current.hasActiveFilters).toBe(true);
  });
});