// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/trip-details/expenses.test.js
// -----------------------------------------------------------------------------
// Unit tests for expense controllers (useHandleDeleteExpense, useHandleApplyFilters, useHandleClearAllFilters)
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

import {
  useHandleDeleteExpense,
  useHandleApplyFilters,
  useHandleClearAllFilters,
} from "../../../../src/controllers/trip-details/expenses";

describe("useHandleDeleteExpense controller", () => {
  const mockFetchMeta = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns handleDeleteExpense function", () => {
    const expenses = [{ _id: "exp_1", title: "Lunch" }];
    const mockSetExpenses = vi.fn();

    const { result } = renderHook(() =>
      useHandleDeleteExpense(expenses, mockSetExpenses, mockFetchMeta)
    );

    expect(typeof result.current.handleDeleteExpense).toBe("function");
  });

  it("filters out deleted expense from the list", () => {
    const initialExpenses = [
      { _id: "exp_1", title: "Lunch" },
      { _id: "exp_2", title: "Dinner" },
      { _id: "exp_3", title: "Coffee" },
    ];
    const mockSetExpenses = vi.fn((updater) => {
      const prev = initialExpenses;
      const next = typeof updater === "function" ? updater(prev) : updater;
      expect(next).toHaveLength(2);
      expect(next.find((e) => e._id === "exp_1")).toBeUndefined();
    });

    const { result } = renderHook(() =>
      useHandleDeleteExpense(initialExpenses, mockSetExpenses, mockFetchMeta)
    );

    act(() => {
      result.current.handleDeleteExpense("exp_1");
    });

    expect(mockSetExpenses).toHaveBeenCalled();
    expect(mockFetchMeta).toHaveBeenCalledWith(true);
  });

  it("calls fetchMeta with true after deletion", () => {
    const expenses = [{ _id: "exp_1", title: "Lunch" }];
    const mockSetExpenses = vi.fn();

    const { result } = renderHook(() =>
      useHandleDeleteExpense(expenses, mockSetExpenses, mockFetchMeta)
    );

    act(() => {
      result.current.handleDeleteExpense("exp_1");
    });

    expect(mockFetchMeta).toHaveBeenCalledTimes(1);
    expect(mockFetchMeta).toHaveBeenCalledWith(true);
  });
});

describe("useHandleApplyFilters controller", () => {
  it("returns handleApplyFilters function", () => {
    const mockSetSearchQuery = vi.fn();
    const mockSetSelectedMembers = vi.fn();
    const mockSetStartDate = vi.fn();
    const mockSetEndDate = vi.fn();
    const mockSetSelectedMonth = vi.fn();

    const { result } = renderHook(() =>
      useHandleApplyFilters(
        mockSetSearchQuery,
        mockSetSelectedMembers,
        mockSetStartDate,
        mockSetEndDate,
        mockSetSelectedMonth
      )
    );

    expect(typeof result.current.handleApplyFilters).toBe("function");
  });

  it("applies all filter values correctly", () => {
    const mockSetSearchQuery = vi.fn();
    const mockSetSelectedMembers = vi.fn();
    const mockSetStartDate = vi.fn();
    const mockSetEndDate = vi.fn();
    const mockSetSelectedMonth = vi.fn();

    const { result } = renderHook(() =>
      useHandleApplyFilters(
        mockSetSearchQuery,
        mockSetSelectedMembers,
        mockSetStartDate,
        mockSetEndDate,
        mockSetSelectedMonth
      )
    );

    const filters = {
      searchQuery: "coffee",
      selectedMembers: [{ _id: "user_1" }],
      startDate: "2024-01-01",
      endDate: "2024-01-31",
      selectedMonth: "2024-01",
    };

    act(() => {
      result.current.handleApplyFilters(filters);
    });

    expect(mockSetSearchQuery).toHaveBeenCalledWith("coffee");
    expect(mockSetSelectedMembers).toHaveBeenCalledWith([{ _id: "user_1" }]);
    expect(mockSetStartDate).toHaveBeenCalledWith("2024-01-01");
    expect(mockSetEndDate).toHaveBeenCalledWith("2024-01-31");
    expect(mockSetSelectedMonth).toHaveBeenCalledWith("2024-01");
  });

  it("handles empty filter values", () => {
    const mockSetSearchQuery = vi.fn();
    const mockSetSelectedMembers = vi.fn();
    const mockSetStartDate = vi.fn();
    const mockSetEndDate = vi.fn();
    const mockSetSelectedMonth = vi.fn();

    const { result } = renderHook(() =>
      useHandleApplyFilters(
        mockSetSearchQuery,
        mockSetSelectedMembers,
        mockSetStartDate,
        mockSetEndDate,
        mockSetSelectedMonth
      )
    );

    const emptyFilters = {
      searchQuery: "",
      selectedMembers: [],
      startDate: "",
      endDate: "",
      selectedMonth: "",
    };

    act(() => {
      result.current.handleApplyFilters(emptyFilters);
    });

    expect(mockSetSearchQuery).toHaveBeenCalledWith("");
    expect(mockSetSelectedMembers).toHaveBeenCalledWith([]);
    expect(mockSetStartDate).toHaveBeenCalledWith("");
    expect(mockSetEndDate).toHaveBeenCalledWith("");
    expect(mockSetSelectedMonth).toHaveBeenCalledWith("");
  });
});

describe("useHandleClearAllFilters controller", () => {
  it("returns handleClearAllFilters function", () => {
    const mockSetSearchQuery = vi.fn();
    const mockSetSelectedMembers = vi.fn();
    const mockSetStartDate = vi.fn();
    const mockSetEndDate = vi.fn();
    const mockSetSelectedMonth = vi.fn();

    const { result } = renderHook(() =>
      useHandleClearAllFilters(
        mockSetSearchQuery,
        mockSetSelectedMembers,
        mockSetStartDate,
        mockSetEndDate,
        mockSetSelectedMonth
      )
    );

    expect(typeof result.current.handleClearAllFilters).toBe("function");
  });

  it("clears all filter values to defaults", () => {
    const mockSetSearchQuery = vi.fn();
    const mockSetSelectedMembers = vi.fn();
    const mockSetStartDate = vi.fn();
    const mockSetEndDate = vi.fn();
    const mockSetSelectedMonth = vi.fn();

    const { result } = renderHook(() =>
      useHandleClearAllFilters(
        mockSetSearchQuery,
        mockSetSelectedMembers,
        mockSetStartDate,
        mockSetEndDate,
        mockSetSelectedMonth
      )
    );

    act(() => {
      result.current.handleClearAllFilters();
    });

    expect(mockSetSearchQuery).toHaveBeenCalledWith("");
    expect(mockSetSelectedMembers).toHaveBeenCalledWith([]);
    expect(mockSetStartDate).toHaveBeenCalledWith("");
    expect(mockSetEndDate).toHaveBeenCalledWith("");
    expect(mockSetSelectedMonth).toHaveBeenCalledWith("");
  });
});