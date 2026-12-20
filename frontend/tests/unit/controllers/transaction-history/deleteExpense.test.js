// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/deleteExpense.test.js
// -----------------------------------------------------------------------------
// Unit tests for the delete expense controller hook
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useHandleDeleteExpense } from "../../../../src/controllers/transaction-history/deleteExpense";

// Mock react-hot-toast (not used by this module but included for consistency)
vi.mock("react-hot-toast", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

const mockApi = {
  delete: vi.fn(),
};

describe("useHandleDeleteExpense", () => {
  const storedUser = { id: "user_123" };
  const friendId = "friend_456";

  const createHook = (
    netBalance = 100,
    deleteConfirm = { _id: "tx_1", amount: 50, paidBy: { _id: "user_123" }, owedBy: [] },
    setDeleteConfirm = vi.fn(),
    setNetBalance = vi.fn(),
    setTransactions = vi.fn(),
    setDeleteSuccessOverlay = vi.fn(),
    setLoading = vi.fn()
  ) => {
    return renderHook(() =>
      useHandleDeleteExpense(
        mockApi,
        storedUser.id,
        friendId,
        netBalance,
        deleteConfirm,
        setDeleteConfirm,
        setNetBalance,
        setTransactions,
        setDeleteSuccessOverlay,
        setLoading
      )
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns handleDeleteExpense function", () => {
    const { result } = createHook();
    expect(typeof result.current.handleDeleteExpense).toBe("function");
  });

  it("does nothing when deleteConfirm is falsy", () => {
    const setDeleteConfirm = vi.fn();
    const setNetBalance = vi.fn();
    const setTransactions = vi.fn();
    const setDeleteSuccessOverlay = vi.fn();
    const setLoading = vi.fn();
    const { result } = createHook(100, null, setDeleteConfirm, setNetBalance, setTransactions, setDeleteSuccessOverlay, setLoading);

    act(() => {
      result.current.handleDeleteExpense();
    });

    expect(mockApi.delete).not.toHaveBeenCalled();
    expect(setNetBalance).not.toHaveBeenCalled();
    expect(setTransactions).not.toHaveBeenCalled();
  });

  it("deletes expense and adjusts net balance when user is payer", async () => {
    const setDeleteConfirm = vi.fn();
    const setTransactions = vi.fn();
    const setNetBalance = vi.fn();
    const setDeleteSuccessOverlay = vi.fn();
    const setLoading = vi.fn();
    const { result } = createHook(100, {
      _id: "tx_1",
      amount: 50,
      paidBy: { _id: "user_123" },
      owedBy: []
    }, setDeleteConfirm, setNetBalance, setTransactions, setDeleteSuccessOverlay, setLoading);

    await act(async () => {
      await result.current.handleDeleteExpense();
    });

    expect(setNetBalance).toHaveBeenCalledWith(50); // 100 - 50 = 50
  });

  it("deletes expense and adjusts net balance when user is not payer", async () => {
    const setDeleteConfirm = vi.fn();
    const setTransactions = vi.fn();
    const setNetBalance = vi.fn();
    const setDeleteSuccessOverlay = vi.fn();
    const setLoading = vi.fn();
    const { result } = createHook(100, { _id: "tx_1", amount: 50, paidBy: { _id: "friend_456" }, owedBy: [] },
     setDeleteConfirm, setNetBalance, setTransactions, setDeleteSuccessOverlay, setLoading);

    await act(async () => {
      await result.current.handleDeleteExpense();
    });

    expect(setNetBalance).toHaveBeenCalledWith(150); // 100 + 50 = 150
  });

  it("handles missing owedBy entries gracefully", async () => {
    const setDeleteConfirm = vi.fn();
    const setTransactions = vi.fn();
    const setNetBalance = vi.fn();
    const setDeleteSuccessOverlay = vi.fn();
    const setLoading = vi.fn();
    const { result } = createHook(100, { _id: "tx_1", amount: 50, paidBy: { _id: "user_123" }, owedBy: [] },
     setDeleteConfirm, setNetBalance, setTransactions, setDeleteSuccessOverlay, setLoading);

    await act(async () => {
      await result.current.handleDeleteExpense();
    });

    // When user is payer and owedBy is empty, txAmount falls back to deleteConfirm.amount (50)
    expect(setNetBalance).toHaveBeenCalledWith(50);
  });

  it("shows success overlay and clears after 2.2 seconds", async () => {
    vi.useFakeTimers();

    const setDeleteSuccessOverlay = vi.fn();
    const setTransactions = vi.fn();
    const setNetBalance = vi.fn();
    const { result } = createHook(
      100,
      { _id: "tx_1", amount: 50, paidBy: { _id: "user_123" }, owedBy: [] },
      vi.fn(),
      setNetBalance,
      setTransactions,
      setDeleteSuccessOverlay,
      vi.fn()
    );

    await act(async () => {
      await result.current.handleDeleteExpense();
    });

    expect(setDeleteSuccessOverlay).toHaveBeenCalledWith(true);

    // Fast-forward setTimeout
    await act(async () => {
      vi.advanceTimersByTime(2200);
    });

    expect(setDeleteSuccessOverlay).toHaveBeenNthCalledWith(2, false);
    vi.useRealTimers();
  });

  it("removes transaction from array", async () => {
    const setTransactions = vi.fn();
    const setDeleteSuccessOverlay = vi.fn();
    const setNetBalance = vi.fn();
    const setLoading = vi.fn();

    // Start with some transactions
    const initialTransactions = [
      { _id: "tx_1", amount: 50, title: "Lunch" },
      { _id: "tx_2", amount: 100, title: "Dinner" }
    ];

    mockApi.delete.mockResolvedValue({});

    const { result } = renderHook(() =>
      useHandleDeleteExpense(
        mockApi,
        storedUser.id,
        friendId,
        100,
        { _id: "tx_1", amount: 50, paidBy: { _id: "user_123" }, owedBy: [] },
        vi.fn(),
        setNetBalance,
        setTransactions,
        setDeleteSuccessOverlay,
        setLoading
      )
    );

    await act(async () => {
      await result.current.handleDeleteExpense();
    });

    expect(setTransactions).toHaveBeenCalled();
    const updaterFn = setTransactions.mock.calls[0][0];
    const updatedTransactions = updaterFn(initialTransactions);
    expect(updatedTransactions).toHaveLength(1);
    expect(updatedTransactions[0]._id).toBe("tx_2");
  });

  it("finds owedBy entry when user is not the payer (user in owedBy array)", async () => {
    const setDeleteConfirm = vi.fn();
    const setTransactions = vi.fn();
    const setNetBalance = vi.fn();
    const setDeleteSuccessOverlay = vi.fn();
    const setLoading = vi.fn();

    // User is NOT the payer, but IS in the owedBy array
    const { result } = createHook(100, {
      _id: "tx_1",
      amount: 60,
      paidBy: { _id: "friend_456" },
      owedBy: [
        { user: { _id: "user_123" }, amount: 40 },
        { user: { _id: "other_user" }, amount: 20 }
      ]
    }, setDeleteConfirm, setNetBalance, setTransactions, setDeleteSuccessOverlay, setLoading);

    await act(async () => {
      await result.current.handleDeleteExpense();
    });

    // User is in owedBy, so it's a negative amount adjustment (they paid, now getting it back)
    expect(setNetBalance).toHaveBeenCalledWith(140); // 100 + 40
  });

  it("finds owedBy entry with nested user object in owedBy array", async () => {
    const setDeleteConfirm = vi.fn();
    const setTransactions = vi.fn();
    const setNetBalance = vi.fn();
    const setDeleteSuccessOverlay = vi.fn();
    const setLoading = vi.fn();

    const { result } = createHook(100, {
      _id: "tx_1",
      amount: 60,
      paidBy: { _id: "friend_456" },
      owedBy: [
        { user: "user_123", amount: 40 } // String user reference
      ]
    }, setDeleteConfirm, setNetBalance, setTransactions, setDeleteSuccessOverlay, setLoading);

    await act(async () => {
      await result.current.handleDeleteExpense();
    });

    expect(setNetBalance).toHaveBeenCalledWith(140); // 100 + 40
  });

  it("handles API delete error and still updates state", async () => {
    const setDeleteConfirm = vi.fn();
    const setTransactions = vi.fn();
    const setNetBalance = vi.fn();
    const setDeleteSuccessOverlay = vi.fn();
    const setLoading = vi.fn();

    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockApi.delete.mockRejectedValue(new Error("Network error"));

    const { result } = createHook(100, {
      _id: "tx_1",
      amount: 50,
      paidBy: { _id: "user_123" },
      owedBy: []
    }, setDeleteConfirm, setNetBalance, setTransactions, setDeleteSuccessOverlay, setLoading);

    await act(async () => {
      await result.current.handleDeleteExpense();
    });

    expect(consoleWarnSpy).toHaveBeenCalled();
    expect(setTransactions).toHaveBeenCalled();
    consoleWarnSpy.mockRestore();
  });

  it("handles owedBy lookup when user is payer finds friend in array", async () => {
    const setDeleteConfirm = vi.fn();
    const setTransactions = vi.fn();
    const setNetBalance = vi.fn();
    const setDeleteSuccessOverlay = vi.fn();
    const setLoading = vi.fn();

    // User is payer, friend is in owedBy array
    const { result } = createHook(100, {
      _id: "tx_1",
      amount: 70,
      paidBy: { _id: "user_123" },
      owedBy: [
        { user: { _id: "friend_456" }, amount: 70 }
      ]
    }, setDeleteConfirm, setNetBalance, setTransactions, setDeleteSuccessOverlay, setLoading);

    await act(async () => {
      await result.current.handleDeleteExpense();
    });

    // User is payer and friend owes them, so subtract the amount
    expect(setNetBalance).toHaveBeenCalledWith(30); // 100 - 70
  });

  it("handles owedBy lookup with string user references", async () => {
    const setDeleteConfirm = vi.fn();
    const setTransactions = vi.fn();
    const setNetBalance = vi.fn();
    const setDeleteSuccessOverlay = vi.fn();
    const setLoading = vi.fn();

    // User is NOT payer, but owedBy has string user reference
    const { result } = createHook(100, {
      _id: "tx_1",
      amount: 50,
      paidBy: { _id: "friend_456" },
      owedBy: [
        { user: "user_123", amount: 50 } // String user reference
      ]
    }, setDeleteConfirm, setNetBalance, setTransactions, setDeleteSuccessOverlay, setLoading);

    await act(async () => {
      await result.current.handleDeleteExpense();
    });

    expect(setNetBalance).toHaveBeenCalledWith(150); // 100 + 50
  });

  it("handles deleteConfirm.paidBy as string without nested _id (line 35)", async () => {
    // Test the branch where paidBy is a string directly (not an object with _id)
    const setDeleteConfirm = vi.fn();
    const setTransactions = vi.fn();
    const setNetBalance = vi.fn();
    const setDeleteSuccessOverlay = vi.fn();
    const setLoading = vi.fn();

    const { result } = createHook(100, {
      _id: "tx_1",
      amount: 50,
      paidBy: "user_123", // String instead of object - line 35 branch
      owedBy: [],
    }, setDeleteConfirm, setNetBalance, setTransactions, setDeleteSuccessOverlay, setLoading);

    await act(async () => {
      await result.current.handleDeleteExpense();
    });

    // User is the payer, so subtract the amount
    expect(setNetBalance).toHaveBeenCalledWith(50); // 100 - 50
  });

  it("handles deleteConfirm.paidBy with nested _id but owedBy user with string reference (line 38)", async () => {
    // Test line 38: (o.user?._id || o.user) === friendId - where user is a string
    const setDeleteConfirm = vi.fn();
    const setTransactions = vi.fn();
    const setNetBalance = vi.fn();
    const setDeleteSuccessOverlay = vi.fn();
    const setLoading = vi.fn();

    // User is NOT payer, friend is in owedBy with string user reference
    const { result } = createHook(100, {
      _id: "tx_1",
      amount: 80,
      paidBy: { _id: "other_user" },
      owedBy: [
        { user: "friend_456", amount: 80 } // String reference - line 38 branch
      ]
    }, setDeleteConfirm, setNetBalance, setTransactions, setDeleteSuccessOverlay, setLoading);

    await act(async () => {
      await result.current.handleDeleteExpense();
    });

    // Non-payer gets the amount added back
    expect(setNetBalance).toHaveBeenCalledWith(180); // 100 + 80
  });

  it("handles deleteConfirm.amount fallback when owedBy entry not found (line 43)", async () => {
    // Test the case where owedEntry is undefined, so txAmount falls back to deleteConfirm.amount || 0
    const setDeleteConfirm = vi.fn();
    const setTransactions = vi.fn();
    const setNetBalance = vi.fn();
    const setDeleteSuccessOverlay = vi.fn();
    const setLoading = vi.fn();

    // User is payer, but owedBy has an entry for a DIFFERENT user
    const { result } = createHook(100, {
      _id: "tx_1",
      amount: 75, // The amount that should be used as fallback
      paidBy: { _id: "user_123" },
      owedBy: [
        { user: { _id: "other_user" }, amount: 50 } // Different user - not friend_456
      ]
    }, setDeleteConfirm, setNetBalance, setTransactions, setDeleteSuccessOverlay, setLoading);

    await act(async () => {
      await result.current.handleDeleteExpense();
    });

    // User is payer, owedBy entry for friend not found, so txAmount falls back to deleteConfirm.amount
    expect(setNetBalance).toHaveBeenCalledWith(25); // 100 - 75
  });
});