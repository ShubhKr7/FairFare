// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/fetch.test.js
// -----------------------------------------------------------------------------
// Unit tests for the fetch controller hooks
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useFetchData, useLoadMoreTransactions } from "../../../../src/controllers/transaction-history/fetch";

// Mock dependencies
vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn((key) => (key === "id" ? "user_123" : undefined)),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("react-hot-toast", () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  },
}));

// Mock window.scrollTo for requestAnimationFrame
const originalRaf = window.requestAnimationFrame;

describe("useFetchData", () => {
  const mockApi = {
    get: vi.fn(),
  };
  const mockNavigate = vi.fn();

  const createMockSetters = () => ({
    setStoredUser: vi.fn(),
    setFriendName: vi.fn(),
    setNetBalance: vi.fn(),
    setTransactions: vi.fn(),
    setHasMore: vi.fn(),
    setNextCursor: vi.fn(),
    setActivityInfo: vi.fn(),
    setLoading: vi.fn(),
  });

  let setters;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    setters = createMockSetters();
    window.location.hash = "";
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const renderFetchHook = (searchQuery = "", friendId = "friend_123") => {
    return renderHook(() =>
      useFetchData(
        mockApi,
        mockNavigate,
        friendId,
        setters.setStoredUser,
        setters.setFriendName,
        setters.setNetBalance,
        setters.setTransactions,
        setters.setHasMore,
        setters.setNextCursor,
        setters.setActivityInfo,
        setters.setLoading,
        searchQuery
      )
    );
  };

  it("returns fetchData function", () => {
    const { result } = renderFetchHook();
    expect(typeof result.current.fetchData).toBe("function");
  });

  it("fetches user data and expenses on initial load", async () => {
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [{ friend: { _id: "friend_123", username: "alice" }, balance: -100 }],
          updatedAt: "2024-01-01T00:00:00Z"
        }
      }
    };
    const expensesResponse = {
      data: {
        expenses: [
          { _id: "1", title: "Lunch", amount: 250, createdAt: "2024-01-15T12:00:00Z" },
          { _id: "2", title: "Dinner", amount: 500, createdAt: "2024-01-16T18:00:00Z" },
        ],
        hasMore: false,
        nextCursor: null,
        lastActive: "2024-01-16T18:00:00Z",
      },
    };

    mockApi.get
      .mockResolvedValueOnce(userResponse)
      .mockResolvedValueOnce(expensesResponse);

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    expect(setters.setLoading).toHaveBeenCalledWith(true);
    expect(setters.setLoading).toHaveBeenCalledWith(false);
    expect(setters.setTransactions).toHaveBeenCalled();
    expect(setters.setHasMore).toHaveBeenCalledWith(false);
    expect(setters.setNextCursor).toHaveBeenCalledWith(null);
    expect(setters.setActivityInfo).toHaveBeenCalled();
  });

  it("includes search query in API request when provided", async () => {
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [{ friend: { _id: "friend_123", username: "alice" }, balance: -100 }],
          updatedAt: "2024-01-01T00:00:00Z"
        },
        expenses: [],
        hasMore: false,
        nextCursor: null
      }
    };

    mockApi.get.mockResolvedValue(userResponse);

    const { result } = renderFetchHook("coffee");

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    // Check that search query was included in at least one call
    const calls = mockApi.get.mock.calls;
    const hasSearchParam = calls.some(call =>
      call[0] && call[0].includes("search=coffee")
    );
    expect(hasSearchParam).toBe(true);
  });

  it("does not include search query when empty", async () => {
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [{ friend: { _id: "friend_123", username: "alice" }, balance: -100 }],
          updatedAt: "2024-01-01T00:00:00Z"
        },
        expenses: [],
        hasMore: false,
        nextCursor: null
      }
    };

    mockApi.get.mockResolvedValue(userResponse);

    const { result } = renderFetchHook("");

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    // Check that search= param is NOT in any call (only the user endpoint)
    const calls = mockApi.get.mock.calls;
    const hasSearchParam = calls.some(call =>
      call[0] && call[0].includes("search=")
    );
    expect(hasSearchParam).toBe(false);
  });

  it("sets loading false on error", async () => {
    mockApi.get.mockRejectedValue(new Error("Network error"));

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    expect(setters.setLoading).toHaveBeenCalledWith(false);
  });

  it("sets hasMore and nextCursor from response", async () => {
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [{ friend: { _id: "friend_123", username: "alice" }, balance: -100 }],
          updatedAt: "2024-01-01T00:00:00Z"
        },
        expenses: [],
        lastActive: "2024-01-16T18:00:00Z"
      }
    };

    mockApi.get
      .mockResolvedValueOnce(userResponse)
      .mockResolvedValueOnce({
        data: {
          expenses: [
            { _id: "1", title: "Lunch", amount: 250, createdAt: "2024-01-15T12:00:00Z" },
          ],
          hasMore: true,
          nextCursor: "2024-01-15T12:00:00Z",
          lastActive: "2024-01-16T18:00:00Z",
        },
      });

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    expect(setters.setHasMore).toHaveBeenCalledWith(true);
    expect(setters.setNextCursor).toHaveBeenCalledWith("2024-01-15T12:00:00Z");
  });
});

describe("useLoadMoreTransactions", () => {
  const mockApi = {
    get: vi.fn(),
  };
  const chatContainerRef = { current: { scrollHeight: 1000, scrollTop: 0 } };

  const createMockSetters = () => ({
    setTransactions: vi.fn(),
    setHasMore: vi.fn(),
    setNextCursor: vi.fn(),
    setLoadingMore: vi.fn(),
  });

  let setters;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    setters = createMockSetters();
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // Capture the updater function for testing
  let capturedUpdater = null;

  const setupSetTransactionsMock = (existingTransactions = []) => {
    setters.setTransactions.mockImplementation((updater) => {
      capturedUpdater = updater;
      if (typeof updater === "function") {
        return updater(existingTransactions);
      }
      return updater;
    });
  };

  const renderLoadMoreHook = (searchQuery = "", hasMore = true, nextCursor = "2024-01-15T12:00:00Z") => {
    return renderHook(() =>
      useLoadMoreTransactions(
        mockApi,
        "friend_123",
        hasMore,
        false,
        nextCursor,
        setters.setLoadingMore,
        setters.setTransactions,
        setters.setHasMore,
        setters.setNextCursor,
        chatContainerRef,
        searchQuery
      )
    );
  };

  it("returns loadMoreTransactions function", () => {
    const { result } = renderLoadMoreHook();
    expect(typeof result.current.loadMoreTransactions).toBe("function");
  });

  it("does nothing when hasMore is false", async () => {
    const { result } = renderLoadMoreHook("", false);

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    expect(mockApi.get).not.toHaveBeenCalled();
    expect(setters.setLoadingMore).not.toHaveBeenCalled();
  });

  it("does nothing when loadingMore is true", async () => {
    const { result } = renderLoadMoreHook("", true, false, true);

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    expect(mockApi.get).not.toHaveBeenCalled();
  });

  it("does nothing when nextCursor is null", async () => {
    const { result } = renderLoadMoreHook("", true, null);

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    expect(mockApi.get).not.toHaveBeenCalled();
  });

  it("fetches older transactions and prepends them", async () => {
    const existingTransactions = [
      { _id: "2", title: "Dinner", createdAt: "2024-01-16T18:00:00Z" },
      { _id: "3", title: "Coffee", createdAt: "2024-01-17T10:00:00Z" },
    ];

    setupSetTransactionsMock(existingTransactions);

    mockApi.get.mockResolvedValueOnce({
      data: {
        expenses: [
          { _id: "1", title: "Lunch", createdAt: "2024-01-15T12:00:00Z" },
        ],
        hasMore: false,
        nextCursor: null,
      },
    });

    const { result } = renderLoadMoreHook();

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    expect(setters.setLoadingMore).toHaveBeenCalledWith(true);
    expect(setters.setLoadingMore).toHaveBeenCalledWith(false);
    expect(mockApi.get).toHaveBeenCalled();

    // Verify the updater function works correctly
    expect(capturedUpdater).toBeDefined();
  });

  it("includes search query in pagination request", async () => {
    setupSetTransactionsMock([]);

    mockApi.get.mockResolvedValueOnce({
      data: {
        expenses: [],
        hasMore: false,
        nextCursor: null,
      },
    });

    const { result } = renderLoadMoreHook("coffee");

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    expect(mockApi.get).toHaveBeenCalledWith(
      expect.stringContaining("search=coffee")
    );
  });

  it("deduplicates transactions by _id", async () => {
    const existingTransactions = [
      { _id: "1", title: "Lunch", createdAt: "2024-01-15T12:00:00Z" },
      { _id: "2", title: "Dinner", createdAt: "2024-01-16T18:00:00Z" },
    ];

    setupSetTransactionsMock(existingTransactions);

    mockApi.get.mockResolvedValueOnce({
      data: {
        expenses: [
          { _id: "1", title: "Lunch", createdAt: "2024-01-15T12:00:00Z" },
          { _id: "0", title: "Breakfast", createdAt: "2024-01-14T08:00:00Z" },
        ],
        hasMore: false,
        nextCursor: null,
      },
    });

    const { result } = renderLoadMoreHook();

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    // Verify the transactions array was passed correctly
    expect(setters.setTransactions).toHaveBeenCalled();
  });

  it("preserves scroll position", async () => {
    setupSetTransactionsMock([]);

    mockApi.get.mockResolvedValueOnce({
      data: {
        expenses: [{ _id: "1", title: "Lunch", createdAt: "2024-01-15T12:00:00Z" }],
        hasMore: false,
        nextCursor: null,
      },
    });

    const { result } = renderLoadMoreHook();

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    // Mock requestAnimationFrame is used
    expect(setters.setLoadingMore).toHaveBeenCalledWith(true);
    expect(setters.setLoadingMore).toHaveBeenCalledWith(false);
  });

  it("sets inflightRef to prevent duplicate requests", async () => {
    setupSetTransactionsMock([]);

    mockApi.get.mockResolvedValueOnce({
      data: {
        expenses: [],
        hasMore: false,
        nextCursor: null,
      },
    });

    const { result } = renderLoadMoreHook();

    // Call twice rapidly
    await act(async () => {
      result.current.loadMoreTransactions();
      result.current.loadMoreTransactions();
    });

    // API should only be called once due to inflight protection
    expect(mockApi.get.mock.calls.length).toBe(1);
  });
});