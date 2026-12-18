// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/trip-details/load-expenses.test.js
// -----------------------------------------------------------------------------
// Unit tests for load-expenses controller (useLoadExpenses, useInfiniteScroll, useResetExpenses, useExpenseFilter)
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

import {
  useLoadExpenses,
  useInfiniteScroll,
  useResetExpenses,
  useExpenseFilter,
} from "../../../../src/controllers/trip-details/load-expenses";

// Mock dependencies before imports
vi.mock("../../../../src/utils/api", () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock("../../../../src/utils/dateUtils", () => ({
  formatDateForPicker: vi.fn(() => "01/31/2024"),
}));

vi.mock("react-hot-toast", () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

import api from "../../../../src/utils/api";

describe("useLoadExpenses controller", () => {
  const mockSetExpenses = vi.fn();
  const mockSetLoadingExpenses = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns loadExpenses function", () => {
    const cursorRef = { current: null };
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const expensesRequestRef = { current: 0 };

    const { result } = renderHook(() =>
      useLoadExpenses(
        "trip_123",
        "",
        [],
        "",
        "",
        "",
        hasMoreRef,
        isFetchingRef,
        expensesRequestRef,
        cursorRef,
        mockSetExpenses,
        mockSetLoadingExpenses
      )
    );

    expect(typeof result.current.loadExpenses).toBe("function");
  });

  it("does not fetch when isFetchingRef.current is true and not resetting", () => {
    const cursorRef = { current: null };
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: true };
    const expensesRequestRef = { current: 0 };

    const { result } = renderHook(() =>
      useLoadExpenses(
        "trip_123",
        "",
        [],
        "",
        "",
        "",
        hasMoreRef,
        isFetchingRef,
        expensesRequestRef,
        cursorRef,
        mockSetExpenses,
        mockSetLoadingExpenses
      )
    );

    act(() => {
      result.current.loadExpenses();
    });

    expect(vi.mocked(api.get)).not.toHaveBeenCalled();
  });

  it("does not fetch when hasMoreRef.current is false and not resetting", () => {
    const cursorRef = { current: "cursor_123" };
    const hasMoreRef = { current: false };
    const isFetchingRef = { current: false };
    const expensesRequestRef = { current: 0 };

    const { result } = renderHook(() =>
      useLoadExpenses(
        "trip_123",
        "",
        [],
        "",
        "",
        "",
        hasMoreRef,
        isFetchingRef,
        expensesRequestRef,
        cursorRef,
        mockSetExpenses,
        mockSetLoadingExpenses
      )
    );

    act(() => {
      result.current.loadExpenses();
    });

    expect(vi.mocked(api.get)).not.toHaveBeenCalled();
  });

  it("fetches expenses on reset=true even when hasMoreRef.current is false", async () => {
    const cursorRef = { current: "cursor_123" };
    const hasMoreRef = { current: false };
    const isFetchingRef = { current: false };
    const expensesRequestRef = { current: 0 };

    vi.mocked(api.get).mockResolvedValue({
      data: { expenses: [{ _id: "exp_1", title: "Lunch" }], hasMore: true, nextCursor: "cursor_456" },
    });

    const { result } = renderHook(() =>
      useLoadExpenses(
        "trip_123",
        "",
        [],
        "",
        "",
        "",
        hasMoreRef,
        isFetchingRef,
        expensesRequestRef,
        cursorRef,
        mockSetExpenses,
        mockSetLoadingExpenses
      )
    );

    await act(async () => {
      await result.current.loadExpenses(true);
    });

    expect(vi.mocked(api.get)).toHaveBeenCalled();
  });

  it("includes search query in params when provided", async () => {
    const cursorRef = { current: null };
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const expensesRequestRef = { current: 0 };

    vi.mocked(api.get).mockResolvedValue({
      data: { expenses: [], hasMore: false, nextCursor: null },
    });

    const { result } = renderHook(() =>
      useLoadExpenses(
        "trip_123",
        "coffee",
        [],
        "",
        "",
        "",
        hasMoreRef,
        isFetchingRef,
        expensesRequestRef,
        cursorRef,
        mockSetExpenses,
        mockSetLoadingExpenses
      )
    );

    await act(async () => {
      await result.current.loadExpenses(false);
    });

    expect(api.get).toHaveBeenCalledWith(
      expect.stringContaining("trip_123/expenses"),
      expect.objectContaining({
        params: expect.objectContaining({
          search: "coffee",
        }),
      })
    );
  });

  it("includes date range params when provided", async () => {
    const cursorRef = { current: null };
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const expensesRequestRef = { current: 0 };

    vi.mocked(api.get).mockResolvedValue({
      data: { expenses: [], hasMore: false, nextCursor: null },
    });

    const { result } = renderHook(() =>
      useLoadExpenses(
        "trip_123",
        "",
        [],
        "2024-01-01",
        "2024-01-31",
        "",
        hasMoreRef,
        isFetchingRef,
        expensesRequestRef,
        cursorRef,
        mockSetExpenses,
        mockSetLoadingExpenses
      )
    );

    await act(async () => {
      await result.current.loadExpenses(false);
    });

    expect(api.get).toHaveBeenCalledWith(
      expect.stringContaining("trip_123/expenses"),
      expect.objectContaining({
        params: expect.objectContaining({
          startDate: "2024-01-01",
          endDate: "2024-01-31",
        }),
      })
    );
  });

  it("includes month range params when selectedMonth is provided", async () => {
    const cursorRef = { current: null };
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const expensesRequestRef = { current: 0 };

    vi.mocked(api.get).mockResolvedValue({
      data: { expenses: [], hasMore: false, nextCursor: null },
    });

    const { result } = renderHook(() =>
      useLoadExpenses(
        "trip_123",
        "",
        [],
        "",
        "",
        "2024-01",
        hasMoreRef,
        isFetchingRef,
        expensesRequestRef,
        cursorRef,
        mockSetExpenses,
        mockSetLoadingExpenses
      )
    );

    await act(async () => {
      await result.current.loadExpenses(false);
    });

    expect(api.get).toHaveBeenCalledWith(
      expect.stringContaining("trip_123/expenses"),
      expect.objectContaining({
        params: expect.objectContaining({
          startDate: "2024-01-01",
        }),
      })
    );
  });

  it("updates cursor and hasMore from response", async () => {
    const cursorRef = { current: null };
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const expensesRequestRef = { current: 0 };

    vi.mocked(api.get).mockResolvedValue({
      data: {
        expenses: [{ _id: "exp_1", title: "Lunch" }],
        hasMore: true,
        nextCursor: "cursor_abc",
      },
    });

    const { result } = renderHook(() =>
      useLoadExpenses(
        "trip_123",
        "",
        [],
        "",
        "",
        "",
        hasMoreRef,
        isFetchingRef,
        expensesRequestRef,
        cursorRef,
        mockSetExpenses,
        mockSetLoadingExpenses
      )
    );

    await act(async () => {
      await result.current.loadExpenses(false);
    });

    expect(cursorRef.current).toBe("cursor_abc");
    expect(hasMoreRef.current).toBe(true);
  });

  it("merges new expenses with existing ones (append mode)", async () => {
    const cursorRef = { current: null };
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const expensesRequestRef = { current: 0 };
    const existingExpenses = [{ _id: "exp_1", title: "Lunch" }];

    vi.mocked(api.get).mockResolvedValue({
      data: {
        expenses: [{ _id: "exp_2", title: "Dinner" }],
        hasMore: false,
        nextCursor: null,
      },
    });

    const mockSetExpensesWithCheck = vi.fn((updater) => {
      const result = typeof updater === "function" ? updater(existingExpenses) : updater;
      expect(result).toHaveLength(2);
    });

    const { result } = renderHook(() =>
      useLoadExpenses(
        "trip_123",
        "",
        [],
        "",
        "",
        "",
        hasMoreRef,
        isFetchingRef,
        expensesRequestRef,
        cursorRef,
        mockSetExpensesWithCheck,
        mockSetLoadingExpenses
      )
    );

    await act(async () => {
      await result.current.loadExpenses(false);
    });
  });
});

describe("useResetExpenses controller", () => {
  it("returns resetExpenses function", () => {
    const cursorRef = { current: "old_cursor" };
    const hasMoreRef = { current: false };
    const isFetchingRef = { current: false };
    const mockLoadExpenses = vi.fn();

    const { result } = renderHook(() =>
      useResetExpenses(
        hasMoreRef,
        isFetchingRef,
        cursorRef,
        mockLoadExpenses
      )
    );

    expect(typeof result.current.resetExpenses).toBe("function");
  });

  it("resets cursor, hasMore, and calls loadExpenses with reset=true", () => {
    const cursorRef = { current: "old_cursor" };
    const hasMoreRef = { current: false };
    const isFetchingRef = { current: false };
    const mockLoadExpenses = vi.fn();

    const { result } = renderHook(() =>
      useResetExpenses(
        hasMoreRef,
        isFetchingRef,
        cursorRef,
        mockLoadExpenses
      )
    );

    act(() => {
      result.current.resetExpenses();
    });

    expect(cursorRef.current).toBeNull();
    expect(hasMoreRef.current).toBe(true);
    expect(mockLoadExpenses).toHaveBeenCalledWith(true);
  });
});

describe("useExpenseFilter controller", () => {
  it("returns filteredExpenses from expenses and debouncedSearch", () => {
    const expenses = [
      { _id: "1", title: "Lunch", category: "Food", subcategory: "Restaurants" },
      { _id: "2", title: "Coffee", category: "Food", subcategory: "Cafe" },
      { _id: "3", title: "Book", category: "Shopping", subcategory: "" },
    ];

    const { result } = renderHook(() =>
      useExpenseFilter(expenses, "lunch")
    );

    expect(result.current.filteredExpenses).toHaveLength(1);
    expect(result.current.filteredExpenses[0]._id).toBe("1");
  });

  it("returns all expenses when debouncedSearch is empty", () => {
    const expenses = [
      { _id: "1", title: "Lunch" },
      { _id: "2", title: "Dinner" },
    ];

    const { result } = renderHook(() =>
      useExpenseFilter(expenses, "")
    );

    expect(result.current.filteredExpenses).toHaveLength(2);
  });

  it("sorts expenses by createdAt descending", () => {
    const expenses = [
      { _id: "1", title: "Lunch", createdAt: "2024-01-15T10:00:00Z" },
      { _id: "2", title: "Dinner", createdAt: "2024-01-16T18:00:00Z" },
      { _id: "3", title: "Coffee", createdAt: "2024-01-14T08:00:00Z" },
    ];

    const { result } = renderHook(() =>
      useExpenseFilter(expenses, "")
    );

    // Should be sorted descending by createdAt
    expect(result.current.filteredExpenses[0]._id).toBe("2");
    expect(result.current.filteredExpenses[1]._id).toBe("1");
    expect(result.current.filteredExpenses[2]._id).toBe("3");
  });

  it("filters by title", () => {
    const expenses = [
      { _id: "1", title: "Lunch with Coffee" },
      { _id: "2", title: "Dinner" },
    ];

    const { result } = renderHook(() =>
      useExpenseFilter(expenses, "coffee")
    );

    expect(result.current.filteredExpenses).toHaveLength(1);
    expect(result.current.filteredExpenses[0]._id).toBe("1");
  });

  it("filters by category", () => {
    const expenses = [
      { _id: "1", title: "Lunch", category: "Food" },
      { _id: "2", title: "Book", category: "Shopping" },
    ];

    const { result } = renderHook(() =>
      useExpenseFilter(expenses, "food")
    );

    expect(result.current.filteredExpenses).toHaveLength(1);
    expect(result.current.filteredExpenses[0]._id).toBe("1");
  });

  it("filters by subcategory", () => {
    const expenses = [
      { _id: "1", title: "Lunch", subcategory: "Restaurants" },
      { _id: "2", title: "Book", subcategory: "Education" },
    ];

    const { result } = renderHook(() =>
      useExpenseFilter(expenses, "restaurants")
    );

    expect(result.current.filteredExpenses).toHaveLength(1);
    expect(result.current.filteredExpenses[0]._id).toBe("1");
  });

  it("handles null/undefined values gracefully", () => {
    const expenses = [
      { _id: "1", title: null, category: null, subcategory: null },
      { _id: "2", title: "Dinner" },
    ];

    const { result } = renderHook(() =>
      useExpenseFilter(expenses, "")
    );

    expect(result.current.filteredExpenses).toHaveLength(2);
  });
});