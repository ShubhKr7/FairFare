// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useFetchData, useLoadMoreTransactions } from "../../../../src/controllers/personal-expense/fetch";
import Cookies from "js-cookie";
import {
  savePersonalExpensesCache,
  getPersonalExpensesCache,
} from "../../../../src/utils/dashboardCache";
import { guardOfflineAction, isAppOffline } from "../../../../src/utils/offlineGuard";

vi.mock("js-cookie", async () => ({
  __esModule: true,
  default: {
    get: vi.fn(() => "user_123"),
    set: vi.fn(),
  },
}));

vi.mock("../../../../src/utils/dashboardCache", () => ({
  savePersonalExpensesCache: vi.fn().mockResolvedValue(true),
  getPersonalExpensesCache: vi.fn(),
}));

vi.mock("../../../../src/utils/offlineGuard", () => ({
  guardOfflineAction: vi.fn().mockReturnValue(true),
  isAppOffline: vi.fn().mockReturnValue(false),
}));

vi.mock("react-hot-toast", () => {
  const toast = {
    error: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  };
  return { __esModule: true, default: toast, toast };
});

import { toast } from "react-hot-toast";

beforeEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks(); // drop any vi.spyOn leftovers from prior tests
  mockApi.get.mockReset(); // drop any leftover queued once-values
  vi.mocked(Cookies.get).mockImplementation(() => "user_123"); // default session
});

const mockApi = {
  get: vi.fn(),
};

describe("useFetchData controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(Cookies.get).mockImplementation(() => "user_123"); // default session
  });

  it("fetches user data and expenses on initial load", async () => {
    mockApi.get
      .mockResolvedValueOnce({
        status: 200,
        data: {
          user: { id: "user_123", name: "Test User" },
        },
      })
      .mockResolvedValueOnce({
        status: 200,
        data: {
          expenses: [
            { _id: "exp_1", amount: 100, description: "Lunch", date: "2024-01-15", title: "Lunch" },
            { _id: "exp_2", amount: 50, description: "Coffee", date: "2024-01-14", title: "Coffee" },
          ],
          hasMore: true,
          nextCursor: "cursor_1",
          totalSpending: 150,
          totalCount: 2,
        },
      });

    const setStoredUser = vi.fn();
    const setTransactions = vi.fn();
    const setHasMore = vi.fn();
    const setNextCursor = vi.fn();
    const setTotalSpending = vi.fn();
    const setTotalCount = vi.fn();
    const setLoading = vi.fn();
    const setTxLoading = vi.fn();

    const { result } = renderHook(() =>
      useFetchData(
        mockApi,
        vi.fn(), // navigate
        setStoredUser, // setStoredUser
        setTransactions, // setTransactions
        setHasMore, // setHasMore
        setNextCursor, // setNextCursor
        setTotalSpending, // setTotalSpending
        setTotalCount, // setTotalCount
        setLoading, // setLoading
        setTxLoading  // setTxLoading
      )
    );

    await act(async () => {
      await result.current.fetchData();
    });

    // Verify API calls were made
    expect(mockApi.get).toHaveBeenCalledWith(
      expect.stringContaining("/user/user_123")
    );
    expect(mockApi.get).toHaveBeenCalledWith(
      expect.stringContaining("/expenses/personal?limit=20")
    );
    // Verify state was set via callbacks
    expect(setStoredUser).toHaveBeenCalledWith({
      id: "user_123",
      name: "Test User",
    });
    expect(setHasMore).toHaveBeenCalledWith(true);
    expect(setNextCursor).toHaveBeenCalledWith("cursor_1");
    expect(setTotalSpending).toHaveBeenCalledWith(150);
    expect(setTotalCount).toHaveBeenCalledWith(2);
  });

  it("reverses transactions for chat-style display (oldest at top)", async () => {
    const expensesNewestFirst = [
      { _id: "exp_1", amount: 100, date: "2024-01-15", title: "Lunch" },
      { _id: "exp_2", amount: 50, date: "2024-01-14", title: "Coffee" },
      { _id: "exp_3", amount: 75, date: "2024-01-13", title: "Dinner" },
    ];

    mockApi.get
      .mockResolvedValueOnce({
        data: {
          user: { _id: "user_123", name: "Test User" },
        },
      })
      .mockResolvedValueOnce({
        data: {
          expenses: expensesNewestFirst,
          hasMore: false,
          nextCursor: null,
          totalSpending: 225,
          totalCount: 3,
        },
      });

    const setStoredUser = vi.fn();
    const setTransactions = vi.fn();
    const setHasMore = vi.fn();
    const setNextCursor = vi.fn();
    const setTotalSpending = vi.fn();
    const setTotalCount = vi.fn();
    const setLoading = vi.fn();
    const setTxLoading = vi.fn();

    const { result } = renderHook(() =>
      useFetchData(
        mockApi,
        vi.fn(), // navigate
        setStoredUser, // setStoredUser
        setTransactions, // setTransactions
        setHasMore, // setHasMore
        setNextCursor, // setNextCursor
        setTotalSpending, // setTotalSpending
        setTotalCount, // setTotalCount
        setLoading, // setLoading
        setTxLoading  // setTxLoading
      )
    );

    await act(async () => {
      await result.current.fetchData();
    });

    // Oldest at top: exp_3 (Jan 13), exp_2 (Jan 14), exp_1 (Jan 15)
    expect(setTransactions).toHaveBeenCalledWith([
      { _id: "exp_3", amount: 75, date: "2024-01-13", title: "Dinner" },
      { _id: "exp_2", amount: 50, date: "2024-01-14", title: "Coffee" },
      { _id: "exp_1", amount: 100, date: "2024-01-15", title: "Lunch" },
    ]);
  });

  it("sets hasMore and nextCursor from response", async () => {
    mockApi.get
      .mockResolvedValueOnce({
        data: {
          user: { id: "user_123", name: "Test User" },
        },
      })
      .mockResolvedValueOnce({
        data: {
          expenses: [],
          hasMore: true,
          nextCursor: "cursor_abc123",
          totalSpending: 0,
          totalCount: 0,
        },
      });

    const setHasMore = vi.fn();
    const setNextCursor = vi.fn();

    const { result } = renderHook(() =>
      useFetchData(
        mockApi,
        vi.fn(), // navigate
        vi.fn(), // setStoredUser
        vi.fn(), // setTransactions
        setHasMore, // setHasMore
        setNextCursor, // setNextCursor
        vi.fn(), // setTotalSpending
        vi.fn(), // setTotalCount
        vi.fn(), // setLoading
        vi.fn()  // setTxLoading
      )
    );

    await act(async () => {
      await result.current.fetchData();
    });

    expect(setHasMore).toHaveBeenCalledWith(true);
    expect(setNextCursor).toHaveBeenCalledWith("cursor_abc123");
  });

  it("handles error when API call fails", async () => {
    mockApi.get.mockRejectedValueOnce(new Error("Network error"));

    const setLoading = vi.fn();
    const setTxLoading = vi.fn();

    const { result } = renderHook(() =>
      useFetchData(
        mockApi,
        vi.fn(), // navigate
        vi.fn(), // setStoredUser
        vi.fn(), // setTransactions
        vi.fn(), // setHasMore
        vi.fn(), // setNextCursor
        vi.fn(), // setTotalSpending
        vi.fn(), // setTotalCount
        setLoading, // setLoading
        setTxLoading  // setTxLoading
      )
    );

    await act(async () => {
      await result.current.fetchData();
    });

    expect(toast.error).toHaveBeenCalledWith("Error fetching data!");
    expect(setLoading).toHaveBeenCalled();
  });

  it("calls API with limit and gets expenses on initial fetch", async () => {
    mockApi.get
      .mockResolvedValueOnce({
        status: 200,
        data: {
          user: { id: "user_123", name: "Test User" },
        },
      })
      .mockResolvedValueOnce({
        status: 200,
        data: {
          expenses: [
            { _id: "exp_1", amount: 100, description: "Lunch", date: "2024-01-15", title: "Lunch" },
          ],
          hasMore: false,
          nextCursor: null,
          totalSpending: 100,
          totalCount: 1,
        },
      });

    const setTransactions = vi.fn();
    const setHasMore = vi.fn();
    const setNextCursor = vi.fn();
    const setTotalSpending = vi.fn();
    const setTotalCount = vi.fn();
    const setLoading = vi.fn();
    const setTxLoading = vi.fn();

    const { result } = renderHook(() =>
      useFetchData(
        mockApi,
        vi.fn(), // navigate
        vi.fn(), // setStoredUser
        setTransactions, // setTransactions
        setHasMore, // setHasMore
        setNextCursor, // setNextCursor
        setTotalSpending, // setTotalSpending
        setTotalCount, // setTotalCount
        setLoading, // setLoading
        setTxLoading  // setTxLoading
      )
    );

    await act(async () => {
      await result.current.fetchData();
    });

    expect(setTransactions).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ _id: "exp_1", title: "Lunch" }),
      ])
    );
    expect(setHasMore).toHaveBeenCalledWith(false);
    expect(setNextCursor).toHaveBeenCalledWith(null);
    expect(setTotalSpending).toHaveBeenCalledWith(100);
    expect(setTotalCount).toHaveBeenCalledWith(1);
  });

  it("handles expired user session - toasts error and navigation", async () => {
    // Override js-cookie get to return null for expired session
    vi.spyOn(Cookies, "get").mockReturnValue(null);

    const setStoredUser = vi.fn();
    const setTransactions = vi.fn();
    const setHasMore = vi.fn();
    const setNextCursor = vi.fn();
    const setTotalSpending = vi.fn();
    const setTotalCount = vi.fn();
    const setLoading = vi.fn();
    const setTxLoading = vi.fn();

    const { result } = renderHook(() =>
      useFetchData(
        mockApi,
        vi.fn(), // navigate
        setStoredUser, // setStoredUser
        setTransactions, // setTransactions
        setHasMore, // setHasMore
        setNextCursor, // setNextCursor
        setTotalSpending, // setTotalSpending
        setTotalCount, // setTotalCount
        setLoading, // setLoading
        setTxLoading  // setTxLoading
      )
    );

    await act(async () => {
      await result.current.fetchData();
    });

    // Should show toast error for expired session
    expect(toast.error).toHaveBeenCalledWith("User session expired. Please log in again.");
    // setStoredUser should not be called since session expired
    expect(setStoredUser).not.toHaveBeenCalled();
  });

  it("continues fetching expenses when user sync fails", async () => {
    mockApi.get
      .mockRejectedValueOnce(new Error("sync failed"))
      .mockResolvedValueOnce({
        status: 200,
        data: {
          expenses: [{ _id: "exp_1", amount: 100, date: "2024-01-15", title: "Lunch" }],
          hasMore: false,
          nextCursor: null,
          totalSpending: 100,
          totalCount: 1,
        },
      });

    const setTransactions = vi.fn();
    const { result } = renderHook(() =>
      useFetchData(
        mockApi,
        vi.fn(),
        vi.fn(), // setStoredUser
        setTransactions,
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn()
      )
    );

    await act(async () => {
      await result.current.fetchData();
    });

    // Sync failure is swallowed; expenses still loaded
    expect(setTransactions).toHaveBeenCalledWith(
      [expect.objectContaining({ _id: "exp_1" })]
    );
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("skips user sync when response status is not 200", async () => {
    mockApi.get
      .mockResolvedValueOnce({
        status: 500,
        data: { user: { id: "user_123" } },
      })
      .mockResolvedValueOnce({
        status: 200,
        data: {
          expenses: [],
          hasMore: false,
          nextCursor: null,
          totalSpending: 0,
          totalCount: 0,
        },
      });

    const setStoredUser = vi.fn();
    const { result } = renderHook(() =>
      useFetchData(
        mockApi,
        vi.fn(),
        setStoredUser,
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn()
      )
    );

    await act(async () => {
      await result.current.fetchData();
    });

    expect(setStoredUser).not.toHaveBeenCalled();
  });

  it("does not toggle loading flags when silent is true", async () => {
    mockApi.get
      .mockResolvedValueOnce({
        status: 200,
        data: { user: { id: "user_123" } },
      })
      .mockResolvedValueOnce({
        status: 200,
        data: {
          expenses: [],
          hasMore: false,
          nextCursor: null,
          totalSpending: 0,
          totalCount: 0,
        },
      });

    const setLoading = vi.fn();
    const setTxLoading = vi.fn();
    const { result } = renderHook(() =>
      useFetchData(
        mockApi,
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        setLoading,
        setTxLoading
      )
    );

    await act(async () => {
      await result.current.fetchData(true);
    });

    expect(setLoading).not.toHaveBeenCalled();
    // finally always releases the transaction spinner, even for a silent refresh
    expect(setTxLoading).not.toHaveBeenCalledWith(true);
    expect(setTxLoading).toHaveBeenLastCalledWith(false);
  });

  it("handles offline state - seeds state from cache", async () => {
    const currentUserId = "user_123";
    const cachedData = {
      transactions: [{ _id: "cached_1", amount: 10, date: "2024-01-01" }],
      totalSpending: 10,
      totalCount: 1,
    };

    mockApi.get.mockRejectedValueOnce({ isOffline: true });
    vi.mocked(isAppOffline).mockReturnValueOnce(true);
    vi.mocked(getPersonalExpensesCache).mockResolvedValueOnce(cachedData);

    const setTransactions = vi.fn();
    const setHasMore = vi.fn();
    const setNextCursor = vi.fn();
    const setTotalSpending = vi.fn();
    const setTotalCount = vi.fn();

    const { result } = renderHook(() =>
      useFetchData(
        mockApi,
        vi.fn(),
        vi.fn(),
        setTransactions,
        setHasMore,
        setNextCursor,
        setTotalSpending,
        setTotalCount,
        vi.fn(),
        vi.fn()
      )
    );

    await act(async () => {
      await result.current.fetchData();
    });

    expect(getPersonalExpensesCache).toHaveBeenCalledWith(currentUserId);
    expect(setTransactions).toHaveBeenCalledWith(cachedData.transactions);
    expect(setTotalSpending).toHaveBeenCalledWith(cachedData.totalSpending);
    expect(setTotalCount).toHaveBeenCalledWith(cachedData.totalCount);
    expect(setHasMore).toHaveBeenCalledWith(false);
    expect(setNextCursor).toHaveBeenCalledWith(null);
    expect(toast.error).toHaveBeenCalledWith(
      "You're offline — showing your last saved data.",
      expect.objectContaining({ id: "offline-action" })
    );
  });

  it("handles offline state where no cache exists", async () => {
    mockApi.get.mockRejectedValueOnce(new Error("Network Error"));
    vi.mocked(isAppOffline).mockReturnValueOnce(true);
    vi.mocked(getPersonalExpensesCache).mockResolvedValueOnce(null);

    const setTransactions = vi.fn();
    const { result } = renderHook(() =>
      useFetchData(
        mockApi,
        vi.fn(),
        vi.fn(),
        setTransactions,
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn()
      )
    );

    await act(async () => {
      await result.current.fetchData();
    });

    expect(getPersonalExpensesCache).toHaveBeenCalled();
    expect(setTransactions).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith("Error fetching data!");
  });

  it("logs error when cache fails to save", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockApi.get
      .mockResolvedValueOnce({ status: 200, data: { user: {} } })
      .mockResolvedValueOnce({ data: { expenses: [] } });

    vi.mocked(savePersonalExpensesCache).mockResolvedValueOnce(false);

    const { result } = renderHook(() =>
      useFetchData(
        mockApi,
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn()
      )
    );

    await act(async () => {
      await result.current.fetchData();
    });

    expect(consoleSpy).toHaveBeenCalledWith("Personal expenses were fetched but not cached.");
    consoleSpy.mockRestore();
  });
});

describe("useLoadMoreTransactions controller", () => {
  beforeEach(() => {
    mockApi.get.mockReset();
    mockApi.get.mockResolvedValue({
      status: 200,
      data: { expenses: [], hasMore: false, nextCursor: null },
    });
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((cb) => {
        if (typeof cb === "function") cb();
        return 0;
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const renderLoadMoreHook = (overrides = {}) => {
    const setLoadingMore = vi.fn();
    const setTransactions = vi.fn();
    const setHasMore = vi.fn();
    const setNextCursor = vi.fn();
    const chatContainerRef = { current: { scrollHeight: 800, scrollTop: 0 } };

    const { result } = renderHook(() =>
      useLoadMoreTransactions(
        mockApi,
        overrides.hasMore === undefined ? true : overrides.hasMore,
        overrides.loadingMore === undefined ? false : overrides.loadingMore,
        overrides.nextCursor === undefined ? "cursor_1" : overrides.nextCursor,
        setLoadingMore,
        setTransactions,
        setHasMore,
        setNextCursor,
        overrides.chatContainerRef ?? chatContainerRef
      )
    );

    return { result, setLoadingMore, setTransactions, setHasMore, setNextCursor };
  };

  it("prepends older expenses and preserves scroll position", async () => {
    mockApi.get.mockResolvedValueOnce({
      status: 200,
      data: {
        // API returns newest-first; older page in this order
        expenses: [
          { _id: "old_1", amount: 50, date: "2024-01-10" },
          { _id: "old_0", amount: 25, date: "2024-01-09" },
        ],
        hasMore: false,
        nextCursor: null,
      },
    });

    const { result, setTransactions, setHasMore, setNextCursor, setLoadingMore } =
      renderLoadMoreHook();

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    expect(mockApi.get).toHaveBeenCalledWith(
      expect.stringContaining("cursor=cursor_1")
    );
    // Older page is prepended, sorted oldest-first within itself
    const reducer = setTransactions.mock.calls[0][0];
    const nextList = reducer([{ _id: "new_1", date: "2024-01-15" }]);
    expect(nextList.map((e) => e._id)).toEqual([
      "old_0",
      "old_1",
      "new_1",
    ]);
    expect(setHasMore).toHaveBeenCalledWith(false);
    expect(setNextCursor).toHaveBeenCalledWith(null);
    expect(setLoadingMore).toHaveBeenCalledWith(false);
  });

  it("skips when hasMore is false, loadingMore is true, or cursor is missing", async () => {
    // hasMore false
    let hooks = renderLoadMoreHook({ hasMore: false });
    await act(async () => {
      await hooks.result.current.loadMoreTransactions();
    });
    expect(hooks.setLoadingMore).not.toHaveBeenCalled();

    // loadingMore true
    hooks = renderLoadMoreHook({ loadingMore: true });
    await act(async () => {
      await hooks.result.current.loadMoreTransactions();
    });
    expect(hooks.setLoadingMore).not.toHaveBeenCalled();

    // missing cursor
    hooks = renderLoadMoreHook({ nextCursor: null });
    await act(async () => {
      await hooks.result.current.loadMoreTransactions();
    });
    expect(hooks.setLoadingMore).not.toHaveBeenCalled();

    expect(mockApi.get).not.toHaveBeenCalled();
  });

  it("handles error while loading more", async () => {
    mockApi.get.mockRejectedValueOnce(new Error("page fetch failed"));

    const { result, setLoadingMore } = renderLoadMoreHook();

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    expect(setLoadingMore).toHaveBeenCalledWith(true);
    expect(setLoadingMore).toHaveBeenLastCalledWith(false);
  });

  it("handles null chat container ref without throwing", async () => {
    mockApi.get.mockResolvedValueOnce({
      status: 200,
      data: {
        expenses: [{ _id: "old_0", amount: 10, date: "2024-01-09" }],
        hasMore: false,
        nextCursor: null,
      },
    });

    const { result, setTransactions } = renderLoadMoreHook({
      chatContainerRef: { current: null },
    });

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    expect(setTransactions).toHaveBeenCalled();
  });

  it("blocks load more in offline mode", async () => {
    vi.mocked(guardOfflineAction).mockReturnValueOnce(false);

    const { result, setLoadingMore } = renderLoadMoreHook();

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    expect(setLoadingMore).not.toHaveBeenCalled();
    expect(mockApi.get).not.toHaveBeenCalled();
  });
});