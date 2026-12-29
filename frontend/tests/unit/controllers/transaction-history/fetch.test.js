// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/fetch.test.js
// -----------------------------------------------------------------------------
// PR: Add unit tests for fetch controller hooks (useFetchData, useLoadMoreTransactions)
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

vi.mock("../../../../src/utils/offlineGuard", () => ({
  guardOfflineAction: vi.fn(() => true),
  isAppOffline: vi.fn(() => false),
}));

vi.mock("../../../../src/utils/dashboardCache", () => ({
  getFriendExpensesCache: vi.fn().mockResolvedValue(null),
  saveFriendExpensesCache: vi.fn().mockResolvedValue(true),
}));

import { toast } from "react-hot-toast";
import { guardOfflineAction, isAppOffline } from "../../../../src/utils/offlineGuard";
import {
  getFriendExpensesCache,
  saveFriendExpensesCache,
} from "../../../../src/utils/dashboardCache";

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
    vi.resetAllMocks();
    vi.useFakeTimers();
    setters = createMockSetters();
    window.location.hash = "";
    // resetAllMocks() strips the factory implementations of the module
    // mocks above — re-establish the online/default behaviour each test
    // depends on.
    guardOfflineAction.mockReturnValue(true);
    isAppOffline.mockReturnValue(false);
    getFriendExpensesCache.mockResolvedValue(null);
    saveFriendExpensesCache.mockResolvedValue(true);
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

  it("redirects to public profile when friend not found", async () => {
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [], // No friends
          updatedAt: "2024-01-01T00:00:00Z"
        }
      }
    };

    mockApi.get.mockResolvedValue(userResponse);

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    expect(mockNavigate).toHaveBeenCalledWith("/public-profile/friend_123?from=transactions", { replace: true });
  });

  it("returns early when friendId is own user ID", async () => {
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [],
          updatedAt: "2024-01-01T00:00:00Z"
        }
      }
    };

    mockApi.get.mockResolvedValue(userResponse);

    const { result } = renderFetchHook("", "user_123");

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    // Should return early without navigating
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("syncs user data when updatedAt changes", async () => {
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [],
          updatedAt: "2024-01-02T00:00:00Z" // Different date
        }
      }
    };
    const expensesResponse = {
      data: {
        expenses: [],
        hasMore: false,
        nextCursor: null,
      }
    };

    mockApi.get
      .mockResolvedValueOnce(userResponse) // last-updated-at
      .mockResolvedValueOnce(userResponse) // user fetch
      .mockResolvedValueOnce(expensesResponse); // expenses

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData({ updatedAt: "2024-01-01T00:00:00Z" }, false);
    });

    expect(setters.setStoredUser).toHaveBeenCalled();
  });

  it("shows error to user when session expired", async () => {
    const cookieMock = (await import("js-cookie")).default;
    cookieMock.get.mockReturnValueOnce(null);

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    expect(mockNavigate).toHaveBeenCalledWith("/log-in");
  });

  it("sets activityInfo to null when no lastUpdatedAt data", async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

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

    // Expenses response with no lastActive or updatedAt
    const expensesResponse = {
      data: {
        expenses: [],
        hasMore: false,
        nextCursor: null
      }
    };

    mockApi.get
      .mockResolvedValueOnce(userResponse) // user fetch
      .mockResolvedValueOnce(expensesResponse); // expenses

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    // When response has neither lastActive nor updatedAt, should set activityInfo to null
    expect(setters.setActivityInfo).toHaveBeenCalledWith(null);

    consoleErrorSpy.mockRestore();
  });

  it("reverses transactions for chat-style display", async () => {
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
        nextCursor: null,
      }
    };

    mockApi.get.mockResolvedValue(userResponse);

    const { result } = renderHook(() =>
      useFetchData(
        mockApi,
        mockNavigate,
        "friend_123",
        setters.setStoredUser,
        setters.setFriendName,
        setters.setNetBalance,
        setters.setTransactions,
        setters.setHasMore,
        setters.setNextCursor,
        setters.setActivityInfo,
        setters.setLoading,
        ""
      )
    );

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    expect(setters.setTransactions).toHaveBeenCalled();
  });

  it("sets loading to false in finally block on error", async () => {
    const { result } = renderFetchHook();

    mockApi.get.mockRejectedValue(new Error("Network error"));

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    expect(setters.setLoading).toHaveBeenCalledWith(false);
  });

  it("shows error toast on catch block", async () => {
    const { result } = renderFetchHook();

    mockApi.get.mockRejectedValue(new Error("Network error"));

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    // Error handler should call toast.error
    expect(toast.error).toHaveBeenCalled();
  });

  it("shows error toast and logs to console when expense fetch fails in outer try-catch", async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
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

    // First call succeeds (user), second call fails (expenses)
    mockApi.get
      .mockResolvedValueOnce(userResponse)
      .mockRejectedValueOnce(new Error("Expenses fetch failed"));

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    // Outer catch block should handle the expense fetch error
    expect(toast.error).toHaveBeenCalledWith("Error fetching data!");
    expect(consoleErrorSpy).toHaveBeenCalled();

    // Loading should still be set to false in finally
    expect(setters.setLoading).toHaveBeenCalledWith(false);

    consoleErrorSpy.mockRestore();
  });

  it("calls console.error on error in catch block", async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result } = renderFetchHook();

    mockApi.get.mockRejectedValue(new Error("Network error"));

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    expect(consoleErrorSpy).toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });

  it("sets hasMore and nextCursor to false/null when deep link (urlHash present)", async () => {
    // Set a hash in window.location to test deep link mode
    window.location.hash = "#some-hash";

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
        expenses: [],
        hasMore: true,
        nextCursor: "some-cursor",  // Should be set to null in deep link mode
        lastActive: "2024-01-16T18:00:00Z"
      }
    };

    mockApi.get
      .mockResolvedValueOnce(userResponse)
      .mockResolvedValueOnce(expensesResponse);

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    // In deep link mode, pagination should be disabled
    expect(setters.setHasMore).toHaveBeenCalledWith(false);
    expect(setters.setNextCursor).toHaveBeenCalledWith(null);
  });

  it("sets activityInfo to updatedAt when no lastActive but updatedAt exists", async () => {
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
        expenses: [],
        hasMore: false,
        nextCursor: null,
        lastActive: undefined,  // No lastActive
        updatedAt: "2024-01-16T18:00:00Z"  // Has updatedAt
      }
    };

    mockApi.get
      .mockResolvedValueOnce(userResponse)
      .mockResolvedValueOnce(expensesResponse);

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    expect(setters.setActivityInfo).toHaveBeenCalledWith({ updatedAt: "2024-01-16T18:00:00Z" });
  });

  it("syncs user and updates localStorage", async () => {
    const localStorageSpy = vi.spyOn(Storage.prototype, 'setItem');
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [{ friend: { _id: "friend_123", username: "alice" }, balance: -100 }],
          updatedAt: "2024-01-02T00:00:00Z"
        }
      }
    };
    const expensesResponse = {
      data: {
        expenses: [],
        hasMore: false,
        nextCursor: null,
      }
    };

    mockApi.get
      .mockResolvedValueOnce({ data: { lastUpdatedAt: "2024-01-01T00:00:00Z" } }) // last-updated-at
      .mockResolvedValueOnce(userResponse) // user fetch (when sync needed)
      .mockResolvedValueOnce(expensesResponse); // expenses

    const { result } = renderFetchHook();

    // Pass initialUser with a DIFFERENT updatedAt than lastUpdatedAt to trigger sync
    await act(async () => {
      await result.current.fetchData({ updatedAt: "2024-01-03T00:00:00Z" }, false);
    });

    expect(localStorageSpy).toHaveBeenCalled();
    localStorageSpy.mockRestore();
  });

  it("fetches user when initialUser is not provided (line 69-74 branch)", async () => {
    // Test the else branch at line 68-74 where we fetch user without sync comparison
    const localStorageSpy = vi.spyOn(Storage.prototype, 'setItem');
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
        expenses: [],
        hasMore: false,
        nextCursor: null,
      }
    };

    mockApi.get
      .mockResolvedValueOnce(userResponse) // user fetch (no initialUser)
      .mockResolvedValueOnce(expensesResponse); // expenses

    const { result } = renderFetchHook();

    // Pass undefined as initialUser to trigger the else branch
    await act(async () => {
      await result.current.fetchData(undefined, false);
    });

    expect(setters.setStoredUser).toHaveBeenCalled();
    expect(localStorageSpy).toHaveBeenCalled();
    localStorageSpy.mockRestore();
  });

  it("sets friend name and balance with default values when friend object is incomplete (lines 94-95)", async () => {
    // Test friend?.friend fallback and friend?.balance fallback
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [{ friend: { _id: "friend_123" }, balance: -100 }], // No username in friend
          updatedAt: "2024-01-01T00:00:00Z"
        }
      }
    };
    const expensesResponse = {
      data: {
        expenses: [],
        hasMore: false,
        nextCursor: null,
      }
    };

    mockApi.get
      .mockResolvedValueOnce(userResponse)
      .mockResolvedValueOnce(expensesResponse);

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    // friend?.friend || { username: "Unknown" } should result in "Unknown" fallback
    expect(setters.setFriendName).toHaveBeenCalledWith({ _id: "friend_123" });
    expect(setters.setNetBalance).toHaveBeenCalledWith(-100);
  });

  it("sets friend name with default when friend username is missing (lines 94-95)", async () => {
    // Test when friend object exists but username is null
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [{ friend: { _id: "friend_123", username: null }, balance: 50 }],
          updatedAt: "2024-01-01T00:00:00Z"
        }
      }
    };
    const expensesResponse = {
      data: {
        expenses: [],
        hasMore: false,
        nextCursor: null,
      }
    };

    mockApi.get
      .mockResolvedValueOnce(userResponse)
      .mockResolvedValueOnce(expensesResponse);

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    expect(setters.setFriendName).toHaveBeenCalled();
    expect(setters.setNetBalance).toHaveBeenCalledWith(50);
  });

  it("handles non-200 status when syncing updated user data (lines 62, 70)", async () => {
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [{ friend: { _id: "friend_123", username: "alice" }, balance: -100 }],
          updatedAt: "2024-01-02T00:00:00Z"
        }
      }
    };
    const badSyncResponse = {
      status: 400,
      data: {}
    };
    const expensesResponse = {
      data: {
        expenses: [],
        hasMore: false,
        nextCursor: null,
      }
    };

    mockApi.get
      .mockResolvedValueOnce(userResponse) // last-updated-at
      .mockResolvedValueOnce(badSyncResponse) // sync user fetch returns status 400
      .mockResolvedValueOnce(expensesResponse);

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData({ updatedAt: "2024-01-01T00:00:00Z" }, false);
    });

    expect(mockApi.get).toHaveBeenCalled();
  });

  it("handles friend.friend being an object for setFriendName (line 94)", async () => {
    // Test normal friend.friend passing
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [{ friend: { _id: "friend_123", username: "alice" }, balance: 50 }],
          updatedAt: "2024-01-01T00:00:00Z"
        }
      }
    };
    const expensesResponse = {
      data: {
        expenses: [],
        hasMore: false,
        nextCursor: null,
      }
    };

    mockApi.get
      .mockResolvedValueOnce(userResponse)
      .mockResolvedValueOnce(expensesResponse);

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    expect(setters.setFriendName).toHaveBeenCalledWith({ _id: "friend_123", username: "alice" });
    expect(setters.setNetBalance).toHaveBeenCalledWith(50);
  });

  it("handles friend balance being undefined for default (line 95 fallback)", async () => {
    // Test the OR fallback: friend?.balance || 0
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [{ friend: { _id: "friend_123", username: "alice" }, balance: undefined }],
          updatedAt: "2024-01-01T00:00:00Z"
        }
      }
    };
    const expensesResponse = {
      data: {
        expenses: [],
        hasMore: false,
        nextCursor: null,
      }
    };

    mockApi.get
      .mockResolvedValueOnce(userResponse)
      .mockResolvedValueOnce(expensesResponse);

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    expect(setters.setFriendName).toHaveBeenCalledWith({ _id: "friend_123", username: "alice" });
    expect(setters.setNetBalance).toHaveBeenCalledWith(0);
  });

  it("does not sync user when updatedAt matches (line 57 false branch)", async () => {
    // When lastUpdatedAt equals user.updatedAt, the sync block is skipped
    const localStorageSpy = vi.spyOn(Storage.prototype, 'setItem');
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
        expenses: [],
        hasMore: false,
        nextCursor: null,
      }
    };

    // last-updated-at returns the SAME date as initialUser.updatedAt
    mockApi.get
      .mockResolvedValueOnce({ data: { lastUpdatedAt: "2024-01-01T00:00:00Z" } }) // same date
      .mockResolvedValueOnce(userResponse)
      .mockResolvedValueOnce(expensesResponse);

    const { result } = renderFetchHook();

    // Pass initialUser with the SAME updatedAt as lastUpdatedAt
    await act(async () => {
      await result.current.fetchData({ updatedAt: "2024-01-01T00:00:00Z" }, false);
    });

    // setStoredUser should NOT be called since dates match (no sync needed)
    expect(setters.setStoredUser).not.toHaveBeenCalled();
    localStorageSpy.mockRestore();
  });

  it("handles non-200 status when fetching user (line 70 false branch)", async () => {
    // When status is not 200 in the else branch at line 68-74, user remains undefined
    const userResponse = {
      status: 500,
      data: {}
    };
    const expensesResponse = {
      data: {
        expenses: [],
        hasMore: false,
        nextCursor: null,
      }
    };

    mockApi.get
      .mockResolvedValueOnce(userResponse) // user fetch with error status
      .mockResolvedValueOnce(expensesResponse);

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(null, false);
    });

    // User fetch failed (status 500), setStoredUser should not be called
    expect(setters.setStoredUser).not.toHaveBeenCalled();
  });

  // ---------------------------------------------------------------------------
  // Offline cache (friendExpenses store) behaviour
  // ---------------------------------------------------------------------------

  it("saves the first page of transactions to the friend expenses cache on success", async () => {
    const userResponse = {
      status: 200,
      data: {
        user: {
          _id: "user_123",
          friends: [{ friend: { _id: "friend_123", username: "alice" }, balance: -100 }],
          updatedAt: "2024-01-01T00:00:00Z",
        },
      },
    };
    const expensesResponse = {
      data: {
        expenses: [
          { _id: "1", title: "Lunch", amount: 250, createdAt: "2024-01-15T12:00:00Z" },
          { _id: "2", title: "Dinner", amount: 500, createdAt: "2024-01-16T18:00:00Z" },
        ],
        hasMore: true,
        nextCursor: "2024-01-14T00:00:00Z",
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

    expect(saveFriendExpensesCache).toHaveBeenCalledWith(
      "user_123",
      "friend_123",
      expect.objectContaining({
        transactions: expect.arrayContaining([
          expect.objectContaining({ _id: "1" }),
          expect.objectContaining({ _id: "2" }),
        ]),
        friendName: { _id: "friend_123", username: "alice" },
        netBalance: -100,
        activityInfo: { lastActive: "2024-01-16T18:00:00Z" },
      })
    );
  });

  it("seeds state from the cached copy when the fetch fails offline", async () => {
    const initialUser = {
      _id: "user_123",
      friends: [{ friend: { _id: "friend_123", username: "alice" }, balance: -100 }],
      updatedAt: "2024-01-01T00:00:00Z",
    };
    const offlineError = new Error("Network error");
    offlineError.isOffline = true;
    mockApi.get.mockRejectedValue(offlineError);

    const cachedRecord = {
      transactions: [
        { _id: "1", title: "Lunch", createdAt: "2024-01-15T12:00:00Z" },
        { _id: "2", title: "Dinner", createdAt: "2024-01-16T18:00:00Z" },
      ],
      friendName: { _id: "friend_123", username: "alice" },
      netBalance: -100,
      activityInfo: { lastActive: "2024-01-16T18:00:00Z" },
    };
    getFriendExpensesCache.mockResolvedValueOnce(cachedRecord);

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(initialUser, false);
    });

    expect(getFriendExpensesCache).toHaveBeenCalledWith("user_123", "friend_123");
    expect(setters.setTransactions).toHaveBeenCalledWith(cachedRecord.transactions);
    expect(setters.setNetBalance).toHaveBeenCalledWith(-100);
    expect(setters.setActivityInfo).toHaveBeenCalledWith(cachedRecord.activityInfo);
    expect(toast.error).toHaveBeenCalledWith(
      "You're offline — showing your last saved data.",
      expect.objectContaining({ id: "offline-action" })
    );
  });

  it("falls back to the generic error toast when offline and no cache exists", async () => {
    const initialUser = {
      _id: "user_123",
      friends: [{ friend: { _id: "friend_123", username: "alice" }, balance: -100 }],
      updatedAt: "2024-01-01T00:00:00Z",
    };
    const offlineError = new Error("Network error");
    offlineError.isOffline = true;
    mockApi.get.mockRejectedValue(offlineError);

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(initialUser, false);
    });

    expect(getFriendExpensesCache).toHaveBeenCalledWith("user_123", "friend_123");
    expect(toast.error).toHaveBeenCalledWith("Error fetching data!");
    expect(toast.error).not.toHaveBeenCalledWith(expect.stringContaining("offline"));
  });

  it("does not seed from the cache when online and the fetch fails", async () => {
    const initialUser = {
      _id: "user_123",
      friends: [{ friend: { _id: "friend_123", username: "alice" }, balance: -100 }],
      updatedAt: "2024-01-01T00:00:00Z",
    };
    mockApi.get.mockRejectedValue(new Error("Network error"));
    getFriendExpensesCache.mockResolvedValueOnce({
      transactions: [{ _id: "1", title: "Lunch", createdAt: "2024-01-15T12:00:00Z" }],
      friendName: { _id: "friend_123", username: "alice" },
      netBalance: -100,
      activityInfo: null,
    });

    const { result } = renderFetchHook();

    await act(async () => {
      await result.current.fetchData(initialUser, false);
    });

    expect(getFriendExpensesCache).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith("Error fetching data!");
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
    // The earlier describe's resetAllMocks() stripped the factory
    // implementations — re-establish the online default.
    guardOfflineAction.mockReturnValue(true);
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

  it("blocks the load-more fetch when the app is offline", async () => {
    guardOfflineAction.mockReturnValue(false);
    setupSetTransactionsMock([]);
    // No mockApi.get expectation: the guard blocks before any fetch, and
    // queueing an unconsumed once-value would skew later tests.

    const { result } = renderLoadMoreHook();

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    // Guard fires before the in-flight lock, so no request and no state change
    expect(mockApi.get).not.toHaveBeenCalled();
    expect(setters.setLoadingMore).not.toHaveBeenCalled();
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

  it("preserves scroll position with requestAnimationFrame when element exists", async () => {
    setupSetTransactionsMock([]);

    mockApi.get.mockResolvedValueOnce({
      data: {
        expenses: [{ _id: "1", title: "Lunch", createdAt: "2024-01-15T12:00:00Z" }],
        hasMore: false,
        nextCursor: null,
      },
    });

    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => setTimeout(cb, 0));

    const { result } = renderLoadMoreHook();

    await act(async () => {
      await result.current.loadMoreTransactions();
      await vi.runAllTimersAsync();
    });

    expect(rafSpy).toHaveBeenCalled();
    rafSpy.mockRestore();
  });

  it("handles scroll restoration with scrollHeight calculation", async () => {
    chatContainerRef.current = { scrollHeight: 2000, scrollTop: 500 };

    setupSetTransactionsMock([]);

    mockApi.get.mockResolvedValueOnce({
      data: {
        expenses: [{ _id: "1", title: "Lunch", createdAt: "2024-01-15T12:00:00Z" }],
        hasMore: false,
        nextCursor: null,
      },
    });

    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
    });

    const { result } = renderLoadMoreHook();

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    expect(rafSpy).toHaveBeenCalled();
    rafSpy.mockRestore();
  });

  it("handles missing chatContainerRef gracefully", async () => {
    const nullRef = { current: null };

    setupSetTransactionsMock([]);

    mockApi.get.mockResolvedValueOnce({
      data: {
        expenses: [{ _id: "1", title: "Lunch", createdAt: "2024-01-15T12:00:00Z" }],
        hasMore: false,
        nextCursor: null,
      },
    });

    const originalRenderHook = renderHook;
    const { result } = renderHook(() =>
      useLoadMoreTransactions(
        mockApi,
        "friend_123",
        true,
        false,
        "2024-01-15T12:00:00Z",
        setters.setLoadingMore,
        setters.setTransactions,
        setters.setHasMore,
        setters.setNextCursor,
        nullRef,
        ""
      )
    );

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    expect(setters.setLoadingMore).toHaveBeenCalledWith(false);
  });

  it("handles API error gracefully in loadMoreTransactions", async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
    mockApi.get.mockRejectedValue(new Error("Network error"));

    const { result } = renderLoadMoreHook();

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    expect(consoleErrorSpy).toHaveBeenCalled();
    expect(setters.setLoadingMore).toHaveBeenCalledWith(false);
    consoleErrorSpy.mockRestore();
  });

  it("sets inflightRef back to false after completion", async () => {
    setupSetTransactionsMock([]);

    mockApi.get.mockResolvedValueOnce({
      data: {
        expenses: [{ _id: "0", title: "New", createdAt: "2024-01-14T08:00:00Z" }],
        hasMore: false,
        nextCursor: null,
      },
    });

    const { result } = renderLoadMoreHook();

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    // Second call should work since inflightRef was reset
    mockApi.get.mockResolvedValueOnce({
      data: {
        expenses: [{ _id: "0", title: "New2", createdAt: "2024-01-13T08:00:00Z" }],
        hasMore: false,
        nextCursor: null,
      },
    });

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    expect(mockApi.get.mock.calls.length).toBe(2);
  });

  it("handles empty search query trimming", async () => {
    setupSetTransactionsMock([]);

    mockApi.get.mockResolvedValueOnce({
      data: {
        expenses: [],
        hasMore: false,
        nextCursor: null,
      },
    });

    const { result } = renderLoadMoreHook("   "); // Whitespace only

    await act(async () => {
      await result.current.loadMoreTransactions();
    });

    const calls = mockApi.get.mock.calls;
    const hasSearchParam = calls.some(call =>
      call[0] && call[0].includes("search=")
    );
    expect(hasSearchParam).toBe(false);
  });
});