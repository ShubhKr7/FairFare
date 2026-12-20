// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/settle.test.js
// -----------------------------------------------------------------------------
// PR: Add comprehensive unit tests for transaction history settle controller hooks
//
// Tests: Testing useConfirmSettle, useHandleSettleBalance, useHandleConfirmYes,
// useHandleConfirmNo hooks with mocked API and toast notifications
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useConfirmSettle, useHandleSettleBalance, useHandleConfirmYes, useHandleConfirmNo } from "../../../../src/controllers/transaction-history/settle";

// Mock dependencies
vi.mock("react-hot-toast", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

import { toast } from "react-hot-toast";

describe("useConfirmSettle", () => {
  it("returns confirmSettle function", () => {
    const setShowConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmSettle(setShowConfirm)
    );
    expect(typeof result.current.confirmSettle).toBe("function");
  });

  it("opens the settle confirmation modal", () => {
    const setShowConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmSettle(setShowConfirm)
    );
    act(() => {
      result.current.confirmSettle();
    });
    expect(setShowConfirm).toHaveBeenCalledWith(true);
  });
});

describe("useHandleSettleBalance", () => {
  const mockApi = {
    post: vi.fn(),
  };
  const storedUser = { email: "user@test.com" };
  const friendName = { email: "friend@test.com", fcmToken: "token123" };
  const userId = "user_123";

  const createHook = (
    netBalance = 100,
    appendTransaction = vi.fn(),
    setLoading = vi.fn(),
    setNetBalance = vi.fn(),
    setSuccessOverlay = vi.fn()
  ) => {
    return renderHook(() =>
      useHandleSettleBalance(
        mockApi,
        storedUser,
        friendName,
        userId,
        netBalance,
        appendTransaction,
        setLoading,
        setNetBalance,
        setSuccessOverlay
      )
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns handleSettleBalance function", () => {
    const { result } = createHook();
    expect(typeof result.current.handleSettleBalance).toBe("function");
  });

  it("shows error when balance is 0", async () => {
    const { result } = createHook(0);

    await act(async () => {
      await result.current.handleSettleBalance();
    });

    expect(toast.error).toHaveBeenCalledWith("No balance to settle.");
  });

  it("settles positive balance (received direction)", async () => {
    mockApi.post.mockResolvedValue({
      data: { balances: { "user_123": 0 }, expense: { _id: "tx_1" } },
    });

    const setNetBalance = vi.fn();
    const { result } = createHook(50, vi.fn(), vi.fn(), setNetBalance, vi.fn());

    await act(async () => {
      await result.current.handleSettleBalance();
    });

    expect(setNetBalance).toHaveBeenCalledWith(0);
    expect(mockApi.post).toHaveBeenCalledWith(
      expect.stringContaining("/user/update-friend-balance"),
      {
        userEmail: "user@test.com",
        friendEmail: "friend@test.com",
        amount: 50,
        action: "received",
        note: "Cleared Everything",
        friendFcmToken: "token123",
      }
    );
  });

  it("settles negative balance (paid direction)", async () => {
    mockApi.post.mockResolvedValue({
      data: { balances: { "user_123": 0 }, expense: { _id: "tx_1" } },
    });

    const setNetBalance = vi.fn();
    const { result } = createHook(-30, vi.fn(), vi.fn(), setNetBalance, vi.fn());

    await act(async () => {
      await result.current.handleSettleBalance();
    });

    expect(setNetBalance).toHaveBeenCalledWith(0);
    expect(mockApi.post).toHaveBeenCalledWith(
      expect.stringContaining("/user/update-friend-balance"),
      {
        userEmail: "user@test.com",
        friendEmail: "friend@test.com",
        amount: 30,
        action: "paid",
        note: "Cleared Everything",
        friendFcmToken: "token123",
      }
    );
  });

  it("shows success overlay and clears after 3 seconds", async () => {
    vi.useFakeTimers();

    mockApi.post.mockResolvedValue({
      data: { balances: { "user_123": 0 }, expense: { _id: "tx_1" } },
    });

    const setSuccessOverlay = vi.fn();
    const { result } = createHook(100, vi.fn(), vi.fn(), vi.fn(), setSuccessOverlay);

    await act(async () => {
      await result.current.handleSettleBalance();
    });

    expect(setSuccessOverlay).toHaveBeenCalledWith({ type: "settled", amount: 100 });

    // Fast-forward setTimeout
    await act(async () => {
      vi.advanceTimersByTime(3000);
    });

    expect(setSuccessOverlay).toHaveBeenNthCalledWith(2, null);
    vi.useRealTimers();
  });

  it("shows error toast when API call fails", async () => {
    mockApi.post.mockRejectedValue(new Error("Network error"));

    const { result } = createHook(100);

    await act(async () => {
      await result.current.handleSettleBalance();
    });

    expect(toast.error).toHaveBeenCalledWith("Please refresh the page first!");
    vi.useRealTimers();
  });

  it("handles response without balances data (line 74 falsy branch)", async () => {
    mockApi.post.mockResolvedValue({
      data: { balances: null, expense: { _id: "tx_1" } },
    });

    const setNetBalance = vi.fn();
    const { result } = createHook(100, vi.fn(), vi.fn(), setNetBalance, vi.fn());

    await act(async () => {
      await result.current.handleSettleBalance();
    });

    // When balances is falsy, setNetBalance should not be called from the balances branch,
    // but line 78 still sets it to 0
    expect(setNetBalance).toHaveBeenCalledWith(0);
    expect(mockApi.post).toHaveBeenCalled();
  });

  it("handles undefined userId when setting balance from response (line 75)", async () => {
    mockApi.post.mockResolvedValue({
      data: { balances: { "undefined": 0 }, expense: { _id: "tx_1" } },
    });

    // Pass undefined userId to test the undefined?.toString() branch
    const { result } = renderHook(() =>
      useHandleSettleBalance(
        mockApi,
        { email: "user@test.com" },
        { email: "friend@test.com", fcmToken: "token123" },
        undefined, // undefined userId
        100,
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn()
      )
    );

    await act(async () => {
      await result.current.handleSettleBalance();
    });

    expect(mockApi.post).toHaveBeenCalled();
  });
});

describe("useHandleConfirmYes", () => {
  it("closes modal and calls handleSettleBalance", () => {
    const setShowConfirm = vi.fn();
    const handleSettleBalance = vi.fn();

    const { result } = renderHook(() =>
      useHandleConfirmYes(setShowConfirm, handleSettleBalance)
    );

    act(() => {
      result.current.handleConfirmYes();
    });

    expect(setShowConfirm).toHaveBeenCalledWith(false);
    expect(handleSettleBalance).toHaveBeenCalled();
  });
});

describe("useHandleConfirmNo", () => {
  it("closes modal", () => {
    const setShowConfirm = vi.fn();
    const { result } = renderHook(() =>
      useHandleConfirmNo(setShowConfirm)
    );

    act(() => {
      result.current.handleConfirmNo();
    });

    expect(setShowConfirm).toHaveBeenCalledWith(false);
  });
});