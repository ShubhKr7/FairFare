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
import toast from "react-hot-toast";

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

  it("shows an error toast when the request fails and is the latest request", async () => {
    const cursorRef = { current: null };
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const expensesRequestRef = { current: 0 };

    vi.mocked(api.get).mockRejectedValueOnce(new Error("Network down"));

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
      await result.current.loadExpenses();
    });

    expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
      "Failed to load expenses"
    );
  });

  it("does not show an error toast when a newer request superseded the failed one", async () => {
    const cursorRef = { current: null };
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const expensesRequestRef = { current: 0 };

    // Two failing requests; the first's requestId no longer matches after the second starts
    vi.mocked(api.get).mockRejectedValue(new Error("Network down"));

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

    // reset=true bypasses the fetching guard, so both can run; the first's
    // requestId is superseded by the second before it settles.
    await act(async () => {
      result.current.loadExpenses(true);
      result.current.loadExpenses(true);
      await Promise.resolve();
    });

    expect(vi.mocked(toast.error)).toHaveBeenCalledTimes(1);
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

describe("useLoadExpenses controller - uncovered lines (38, 46, 86)", () => {
  const mockSetExpenses = vi.fn();
  const mockSetLoadingExpenses = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("includes cursor in params when currentCursor is set (line 38)", async () => {
    const cursorRef = { current: "existing_cursor" };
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
          cursor: "existing_cursor",
        }),
      })
    );
  });

  it("includes participants in params when selectedMembers has members (line 46)", async () => {
    const cursorRef = { current: null };
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const expensesRequestRef = { current: 0 };
    const selectedMembers = ["member_1", "member_2", "member_3"];

    vi.mocked(api.get).mockResolvedValue({
      data: { expenses: [], hasMore: false, nextCursor: null },
    });

    const { result } = renderHook(() =>
      useLoadExpenses(
        "trip_123",
        "",
        selectedMembers,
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
          participants: "member_1,member_2,member_3",
        }),
      })
    );
  });

  it("returns newExpenses directly when reset=true (line 86)", async () => {
    const cursorRef = { current: "cursor_123" };
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const expensesRequestRef = { current: 0 };
    const newExpensesFromApi = [{ _id: "exp_1", title: "Lunch" }];

    vi.mocked(api.get).mockResolvedValue({
      data: { expenses: newExpensesFromApi, hasMore: false, nextCursor: null },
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

    // When reset=true, setExpenses should be called with the new expenses directly
    expect(mockSetExpenses).toHaveBeenCalled();
    const callArg = mockSetExpenses.mock.calls[0][0];
    // The argument is a function, so we call it to get the result
    const resultExpenses = typeof callArg === "function" ? callArg([]) : callArg;
    expect(resultExpenses).toEqual(newExpensesFromApi);
  });
});

describe("useInfiniteScroll controller - uncovered lines", () => {
  let observerInstances;

  // Build a constructable IntersectionObserver mock capturing instances
  function setupObserverMock() {
    observerInstances = [];
    global.IntersectionObserver = class MockIntersectionObserver {
      constructor(callback, options) {
        this.callback = callback;
        this.options = options;
        this.observe = vi.fn();
        this.disconnect = vi.fn();
        observerInstances.push(this);
      }
    };
  }

  it("returns undefined when loaderRef.current is null (line 133)", () => {
    setupObserverMock();
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const loadExpenses = vi.fn();
    const loaderRef = { current: null };

    const { result } = renderHook(() =>
      useInfiniteScroll(loaderRef, hasMoreRef, isFetchingRef, loadExpenses)
    );

    // The observer is never created because el is null
    expect(result.current).toBeUndefined();
    expect(observerInstances).toHaveLength(0);
  });

  it("sets up and tears down IntersectionObserver when element exists", () => {
    setupObserverMock();
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const loadExpenses = vi.fn();

    const loaderRef = { current: document.createElement("div") };

    const { unmount } = renderHook(() =>
      useInfiniteScroll(loaderRef, hasMoreRef, isFetchingRef, loadExpenses)
    );

    expect(observerInstances).toHaveLength(1);
    const observer = observerInstances[0];
    expect(observer.observe).toHaveBeenCalled();

    // Cleanup runs disconnect
    unmount();
    expect(observer.disconnect).toHaveBeenCalled();
  });

  it("calls loadExpenses when element intersects and hasMore is true", () => {
    setupObserverMock();
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const loadExpenses = vi.fn();

    const loaderRef = { current: document.createElement("div") };

    renderHook(() =>
      useInfiniteScroll(loaderRef, hasMoreRef, isFetchingRef, loadExpenses)
    );

    const observer = observerInstances[0];

    // Simulate intersection
    observer.callback([{ isIntersecting: true, target: loaderRef.current }]);

    expect(loadExpenses).toHaveBeenCalledWith(false);
  });

  it("does not call loadExpenses when already fetching", () => {
    setupObserverMock();
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: true }; // Already fetching
    const loadExpenses = vi.fn();

    const loaderRef = { current: document.createElement("div") };

    renderHook(() =>
      useInfiniteScroll(loaderRef, hasMoreRef, isFetchingRef, loadExpenses)
    );

    const observer = observerInstances[0];

    // Simulate intersection
    observer.callback([{ isIntersecting: true, target: loaderRef.current }]);

    expect(loadExpenses).not.toHaveBeenCalled();
  });

  it("does not call loadExpenses when no more items", () => {
    setupObserverMock();
    const hasMoreRef = { current: false };
    const isFetchingRef = { current: false };
    const loadExpenses = vi.fn();

    const loaderRef = { current: document.createElement("div") };

    renderHook(() =>
      useInfiniteScroll(loaderRef, hasMoreRef, isFetchingRef, loadExpenses)
    );

    const observer = observerInstances[0];

    // Simulate intersection
    observer.callback([{ isIntersecting: true, target: loaderRef.current }]);

    expect(loadExpenses).not.toHaveBeenCalled();
  });

  it("does not trigger when element is not intersecting", () => {
    setupObserverMock();
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const loadExpenses = vi.fn();

    const loaderRef = { current: document.createElement("div") };

    renderHook(() =>
      useInfiniteScroll(loaderRef, hasMoreRef, isFetchingRef, loadExpenses)
    );

    const observer = observerInstances[0];

    // Not intersecting
    observer.callback([{ isIntersecting: false, target: loaderRef.current }]);

    expect(loadExpenses).not.toHaveBeenCalled();
  });

  it("uses correct threshold option", () => {
    setupObserverMock();
    const hasMoreRef = { current: true };
    const isFetchingRef = { current: false };
    const loadExpenses = vi.fn();

    const loaderRef = { current: document.createElement("div") };

    renderHook(() =>
      useInfiniteScroll(loaderRef, hasMoreRef, isFetchingRef, loadExpenses)
    );

    const observer = observerInstances[0];
    expect(observer.options).toEqual({ threshold: 0.1 });
  });
});